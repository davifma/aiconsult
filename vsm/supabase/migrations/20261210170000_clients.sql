-- Recorte 2 (T024 Parcela A): persistência de clientes e vínculo de autorização com RLS.
-- Preserva isolamento estrito entre consultores e clientes; inclusion_permission não concede acesso a clientes.

CREATE TABLE public.client (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(btrim(name)) > 0 AND char_length(btrim(name)) <= 160),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.client_consultant (
    client_id uuid NOT NULL REFERENCES public.client(id) ON DELETE CASCADE,
    identity_id uuid NOT NULL REFERENCES public."identity"(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (client_id, identity_id)
);

CREATE INDEX client_consultant_identity_idx
    ON public.client_consultant (identity_id, client_id);

REVOKE ALL ON TABLE public.client, public.client_consultant
    FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.client ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_consultant ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.client, public.client_consultant TO authenticated;

CREATE POLICY client_consultant_select_authorized
    ON public.client_consultant
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            JOIN public.consultant_registration cr
              ON cr.identity_id = i.id
             AND cr.status = 'active'
            WHERE i.id = client_consultant.identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
              AND i.status = 'active'
        )
    );

CREATE POLICY client_select_authorized
    ON public.client
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.client_consultant cc
            JOIN public."identity" i
              ON i.id = cc.identity_id
             AND i.status = 'active'
            JOIN public.consultant_registration cr
              ON cr.identity_id = i.id
             AND cr.status = 'active'
            WHERE cc.client_id = client.id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
    );

CREATE OR REPLACE FUNCTION public._require_active_consultant_identity_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    subject text := auth.uid()::text;
    v_identity_id uuid;
BEGIN
    IF subject IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT i.id
    INTO v_identity_id
    FROM public."identity" i
    JOIN public.consultant_registration cr
      ON cr.identity_id = i.id
     AND cr.status = 'active'
    WHERE i.auth_subject = subject
      AND i.status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active consultant profile required'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_identity_id;
END
$function$;

REVOKE ALL ON FUNCTION public._require_active_consultant_identity_id()
    FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.list_authorized_clients()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_clients jsonb;
BEGIN
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', c.id,
                'name', c.name,
                'status', c.status,
                'created_at', c.created_at,
                'updated_at', c.updated_at
            )
            ORDER BY c.created_at DESC, c.name ASC
        ),
        '[]'::jsonb
    )
    INTO v_clients
    FROM public.client c
    JOIN public.client_consultant cc
      ON cc.client_id = c.id
    WHERE cc.identity_id = v_identity_id;

    RETURN v_clients;
END
$function$;

REVOKE ALL ON FUNCTION public.list_authorized_clients() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_authorized_clients() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_authorized_client(p_client_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_client public.client%ROWTYPE;
BEGIN
    SELECT c.*
    INTO v_client
    FROM public.client c
    JOIN public.client_consultant cc
      ON cc.client_id = c.id
    WHERE c.id = p_client_id
      AND cc.identity_id = v_identity_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Client access denied'
            USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(
        'id', v_client.id,
        'name', v_client.name,
        'status', v_client.status,
        'created_at', v_client.created_at,
        'updated_at', v_client.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.get_authorized_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_authorized_client(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_authorized_client(p_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_trimmed_name text := btrim(coalesce(p_name, ''));
    v_client public.client%ROWTYPE;
BEGIN
    IF char_length(v_trimmed_name) = 0 OR char_length(v_trimmed_name) > 160 THEN
        RAISE EXCEPTION 'Invalid client name'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.client (name, status)
    VALUES (v_trimmed_name, 'active')
    RETURNING * INTO v_client;

    INSERT INTO public.client_consultant (client_id, identity_id)
    VALUES (v_client.id, v_identity_id);

    RETURN jsonb_build_object(
        'id', v_client.id,
        'name', v_client.name,
        'status', v_client.status,
        'created_at', v_client.created_at,
        'updated_at', v_client.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.create_authorized_client(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_authorized_client(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_authorized_client(
    p_client_id uuid,
    p_name text DEFAULT NULL,
    p_status text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_existing public.client%ROWTYPE;
    v_next_name text;
    v_next_status text;
    v_updated public.client%ROWTYPE;
BEGIN
    IF p_name IS NULL AND p_status IS NULL THEN
        RAISE EXCEPTION 'At least one field must be provided for update'
            USING ERRCODE = '22023';
    END IF;

    SELECT c.*
    INTO v_existing
    FROM public.client c
    JOIN public.client_consultant cc
      ON cc.client_id = c.id
    WHERE c.id = p_client_id
      AND cc.identity_id = v_identity_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Client access denied'
            USING ERRCODE = '42501';
    END IF;

    IF p_name IS NOT NULL THEN
        v_next_name := btrim(p_name);
        IF char_length(v_next_name) = 0 OR char_length(v_next_name) > 160 THEN
            RAISE EXCEPTION 'Invalid client name'
                USING ERRCODE = '22023';
        END IF;
    ELSE
        v_next_name := v_existing.name;
    END IF;

    IF p_status IS NOT NULL THEN
        IF p_status NOT IN ('active', 'inactive') THEN
            RAISE EXCEPTION 'Invalid client status'
                USING ERRCODE = '22023';
        END IF;
        v_next_status := p_status;
    ELSE
        v_next_status := v_existing.status;
    END IF;

    UPDATE public.client
    SET name = v_next_name,
        status = v_next_status,
        updated_at = now()
    WHERE id = v_existing.id
    RETURNING * INTO v_updated;

    RETURN jsonb_build_object(
        'id', v_updated.id,
        'name', v_updated.name,
        'status', v_updated.status,
        'created_at', v_updated.created_at,
        'updated_at', v_updated.updated_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.update_authorized_client(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_authorized_client(uuid, text, text) TO authenticated;
