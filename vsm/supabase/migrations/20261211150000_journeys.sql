-- Recorte 3 (T024 Parcela B): persistência de jornadas, participações e políticas RLS.
-- Garante isolamento por cliente/jornada/perfil, associação automática do consultor criador,
-- igualdade administrativa sem privilégio exclusivo de autoria e ausência de acesso lateral.

CREATE TABLE public.journey (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id uuid NOT NULL REFERENCES public.client(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) > 0 AND char_length(btrim(name)) <= 160),
    description text NOT NULL DEFAULT '' CHECK (char_length(btrim(description)) <= 1000),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_by_consultant_id uuid NOT NULL REFERENCES public."identity"(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX journey_client_created_idx
    ON public.journey (client_id, created_at DESC);

CREATE TABLE public.participation (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    identity_id uuid NOT NULL REFERENCES public."identity"(id),
    journey_id uuid NOT NULL REFERENCES public.journey(id) ON DELETE CASCADE,
    profile text NOT NULL CHECK (profile IN ('consultoria', 'governanca', 'operacional')),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'removed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    removed_at timestamptz
);

CREATE UNIQUE INDEX participation_active_unique_idx
    ON public.participation (identity_id, journey_id, profile)
    WHERE status IN ('pending', 'active');

CREATE INDEX participation_journey_identity_idx
    ON public.participation (journey_id, identity_id, profile, status);

CREATE INDEX participation_identity_status_idx
    ON public.participation (identity_id, status, profile);

REVOKE ALL ON TABLE public.journey, public.participation
    FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.journey ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participation ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.journey, public.participation TO authenticated;

CREATE POLICY participation_select_self
    ON public.participation
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = participation.identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
              AND i.status = 'active'
        )
    );

CREATE POLICY journey_select_authorized
    ON public.journey
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.participation p
            JOIN public."identity" i
              ON i.id = p.identity_id
             AND i.status = 'active'
            WHERE p.journey_id = journey.id
              AND p.status = 'active'
              AND i.auth_subject = (SELECT auth.uid()::text)
              AND (
                  p.profile <> 'consultoria'
                  OR EXISTS (
                      SELECT 1
                      FROM public.consultant_registration cr
                      WHERE cr.identity_id = i.id
                        AND cr.status = 'active'
                  )
              )
        )
    );

CREATE OR REPLACE FUNCTION public.list_authorized_journeys(p_client_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_has_client_context boolean;
    v_journeys jsonb;
BEGIN
    IF p_client_id IS NOT NULL THEN
        SELECT (
            EXISTS (
                SELECT 1
                FROM public.client_consultant cc
                WHERE cc.client_id = p_client_id
                  AND cc.identity_id = v_identity_id
            )
            OR EXISTS (
                SELECT 1
                FROM public.journey j
                JOIN public.participation p
                  ON p.journey_id = j.id
                WHERE j.client_id = p_client_id
                  AND p.identity_id = v_identity_id
                  AND p.profile = 'consultoria'
                  AND p.status = 'active'
            )
        )
        INTO v_has_client_context;

        IF NOT v_has_client_context THEN
            RAISE EXCEPTION 'Client access denied'
                USING ERRCODE = '42501';
        END IF;
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', j.id,
                'client_id', j.client_id,
                'client_name', c.name,
                'name', j.name,
                'description', j.description,
                'status', j.status,
                'created_at', j.created_at,
                'updated_at', j.updated_at
            )
            ORDER BY j.created_at DESC, j.name ASC
        ),
        '[]'::jsonb
    )
    INTO v_journeys
    FROM public.journey j
    JOIN public.client c
      ON c.id = j.client_id
    JOIN public.participation p
      ON p.journey_id = j.id
     AND p.identity_id = v_identity_id
     AND p.profile = 'consultoria'
     AND p.status = 'active'
    WHERE p_client_id IS NULL OR j.client_id = p_client_id;

    RETURN v_journeys;
END
$function$;

REVOKE ALL ON FUNCTION public.list_authorized_journeys(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_authorized_journeys(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_authorized_journey(p_journey_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_journey record;
BEGIN
    SELECT
        j.id,
        j.client_id,
        c.name AS client_name,
        j.name,
        j.description,
        j.status,
        j.created_at,
        j.updated_at
    INTO v_journey
    FROM public.journey j
    JOIN public.client c
      ON c.id = j.client_id
    JOIN public.participation p
      ON p.journey_id = j.id
     AND p.identity_id = v_identity_id
     AND p.profile = 'consultoria'
     AND p.status = 'active'
    WHERE j.id = p_journey_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Journey access denied'
            USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(
        'id', v_journey.id,
        'client_id', v_journey.client_id,
        'client_name', v_journey.client_name,
        'name', v_journey.name,
        'description', v_journey.description,
        'status', v_journey.status,
        'created_at', v_journey.created_at,
        'updated_at', v_journey.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.get_authorized_journey(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_authorized_journey(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_authorized_journey(
    p_client_id uuid,
    p_name text,
    p_description text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_client_name text;
    v_trimmed_name text := btrim(coalesce(p_name, ''));
    v_trimmed_description text := btrim(coalesce(p_description, ''));
    v_journey public.journey%ROWTYPE;
BEGIN
    SELECT c.name
    INTO v_client_name
    FROM public.client c
    JOIN public.client_consultant cc
      ON cc.client_id = c.id
    WHERE c.id = p_client_id
      AND cc.identity_id = v_identity_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Client access denied'
            USING ERRCODE = '42501';
    END IF;

    IF char_length(v_trimmed_name) = 0 OR char_length(v_trimmed_name) > 160 THEN
        RAISE EXCEPTION 'Invalid journey name'
            USING ERRCODE = '22023';
    END IF;

    IF char_length(v_trimmed_description) > 1000 THEN
        RAISE EXCEPTION 'Invalid journey description'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.journey (
        client_id,
        name,
        description,
        status,
        created_by_consultant_id
    )
    VALUES (
        p_client_id,
        v_trimmed_name,
        v_trimmed_description,
        'active',
        v_identity_id
    )
    RETURNING * INTO v_journey;

    INSERT INTO public.participation (
        identity_id,
        journey_id,
        profile,
        status
    )
    VALUES (
        v_identity_id,
        v_journey.id,
        'consultoria',
        'active'
    );

    RETURN jsonb_build_object(
        'id', v_journey.id,
        'client_id', v_journey.client_id,
        'client_name', v_client_name,
        'name', v_journey.name,
        'description', v_journey.description,
        'status', v_journey.status,
        'created_at', v_journey.created_at,
        'updated_at', v_journey.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.create_authorized_journey(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_authorized_journey(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_authorized_journey(
    p_journey_id uuid,
    p_name text DEFAULT NULL,
    p_description text DEFAULT NULL,
    p_status text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_existing public.journey%ROWTYPE;
    v_client_name text;
    v_next_name text;
    v_next_description text;
    v_next_status text;
    v_updated public.journey%ROWTYPE;
BEGIN
    IF p_name IS NULL AND p_description IS NULL AND p_status IS NULL THEN
        RAISE EXCEPTION 'At least one field must be provided for update'
            USING ERRCODE = '22023';
    END IF;

    -- Igualdade administrativa (FR-016C / AC35 / AC36): qualquer consultor com participação
    -- ativa de Consultoria na jornada possui direitos equivalentes, sem privilégio do criador.
    SELECT j.*
    INTO v_existing
    FROM public.journey j
    JOIN public.participation p
      ON p.journey_id = j.id
     AND p.identity_id = v_identity_id
     AND p.profile = 'consultoria'
     AND p.status = 'active'
    WHERE j.id = p_journey_id
    FOR UPDATE OF j;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Journey access denied'
            USING ERRCODE = '42501';
    END IF;

    IF p_name IS NOT NULL THEN
        v_next_name := btrim(p_name);
        IF char_length(v_next_name) = 0 OR char_length(v_next_name) > 160 THEN
            RAISE EXCEPTION 'Invalid journey name'
                USING ERRCODE = '22023';
        END IF;
    ELSE
        v_next_name := v_existing.name;
    END IF;

    IF p_description IS NOT NULL THEN
        v_next_description := btrim(p_description);
        IF char_length(v_next_description) > 1000 THEN
            RAISE EXCEPTION 'Invalid journey description'
                USING ERRCODE = '22023';
        END IF;
    ELSE
        v_next_description := v_existing.description;
    END IF;

    IF p_status IS NOT NULL THEN
        IF p_status NOT IN ('active', 'inactive') THEN
            RAISE EXCEPTION 'Invalid journey status'
                USING ERRCODE = '22023';
        END IF;
        v_next_status := p_status;
    ELSE
        v_next_status := v_existing.status;
    END IF;

    UPDATE public.journey
    SET name = v_next_name,
        description = v_next_description,
        status = v_next_status,
        updated_at = now()
    WHERE id = v_existing.id
    RETURNING * INTO v_updated;

    SELECT c.name
    INTO v_client_name
    FROM public.client c
    WHERE c.id = v_updated.client_id;

    RETURN jsonb_build_object(
        'id', v_updated.id,
        'client_id', v_updated.client_id,
        'client_name', v_client_name,
        'name', v_updated.name,
        'description', v_updated.description,
        'status', v_updated.status,
        'created_at', v_updated.created_at,
        'updated_at', v_updated.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.update_authorized_journey(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_authorized_journey(uuid, text, text, text) TO authenticated;
