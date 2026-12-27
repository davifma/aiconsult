-- T168: Projeção somente leitura do diretório unificado Consultores
-- (AMB-08, AMB-09, FR-035C a FR-035G, R18, R20, ARCH-001, PRES-001).
-- Sem DDL de tabelas/colunas: apenas funções. A lógica de escopo e consolidação fica
-- em funções privadas (revogadas de todos os papéis de API) compartilhadas pelas duas
-- RPCs públicas, executadas somente por `authenticated` com `auth.uid()`.
--
-- Regras de consolidação:
--   * consultor cadastrado (ativo/desativado, não excluído): chave `consultant:<identity_id>`;
--     todo consultor ativo vê apenas nome e situação (sem e-mail de cadastro);
--   * convites são visíveis somente ao próprio emissor com `inclusion_permission` ativa;
--   * convite aceito pertence à identidade em `invited_identity_id` (nunca inferida pelo e-mail atual);
--   * convites não aceitos do mesmo e-mail e do mesmo emissor pertencem ao aceite autorizado
--     comprovado mais próximo posterior à sua criação (sem fundir identidades diferentes);
--   * os demais convites formam uma entrada `invite:<id do mais recente>` por e-mail.

CREATE OR REPLACE FUNCTION public._consultant_directory_operator()
RETURNS TABLE (
    operator_identity_id uuid,
    operator_can_invite boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
DECLARE
    v_subject text := auth.uid()::text;
    v_identity_id uuid;
BEGIN
    IF v_subject IS NULL THEN
        RAISE EXCEPTION 'authentication_required'
            USING ERRCODE = '42501';
    END IF;

    SELECT i.id
    INTO v_identity_id
    FROM public."identity" i
    JOIN public.consultant_registration cr
      ON cr.identity_id = i.id
     AND cr.status = 'active'
    WHERE i.auth_subject = v_subject
      AND i.status = 'active';

    IF v_identity_id IS NULL THEN
        RAISE EXCEPTION 'consultant_profile_required'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        v_identity_id,
        EXISTS (
            SELECT 1
            FROM public.inclusion_permission ip
            WHERE ip.identity_id = v_identity_id
              AND ip.status = 'active'
        );
END
$function$;

REVOKE ALL ON FUNCTION public._consultant_directory_operator()
    FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public._consultant_directory_entries()
RETURNS TABLE (
    entry_key text,
    entry_kind text,
    identity_id uuid,
    display_name text,
    email text,
    current_status text,
    latest_invitation_id uuid,
    latest_invitation_expires_at timestamptz,
    authorized_invitation_count integer,
    can_invite_consultants boolean,
    can_deactivate_consultants boolean,
    sort_ts timestamptz,
    invitation_ids uuid[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
DECLARE
    v_operator uuid;
    v_can boolean;
BEGIN
    SELECT o.operator_identity_id, o.operator_can_invite
    INTO v_operator, v_can
    FROM public._consultant_directory_operator() o;

    RETURN QUERY
    WITH reg AS (
        SELECT
            cr.identity_id AS rid,
            i.display_name::text AS rname,
            cr.status AS rstatus,
            cr.created_at AS rcreated
        FROM public.consultant_registration cr
        JOIN public."identity" i ON i.id = cr.identity_id
        WHERE cr.status IN ('active', 'deactivated')
          AND i.status <> 'deleted'
    ),
    own_inv AS (
        SELECT
            pi.id AS oid,
            pi.invited_email AS oemail,
            pi.invited_identity_id AS oidentity,
            pi.expires_at AS oexp,
            pi.created_at AS ocre,
            pi.accepted_at AS oacc,
            pi.revoked_at AS orev,
            CASE
                WHEN pi.status = 'accepted' THEN 'accepted'
                WHEN pi.status = 'revoked' THEN 'revoked'
                WHEN pi.status = 'expired'
                  OR (pi.status = 'pending' AND pi.expires_at <= now()) THEN 'expired'
                ELSE 'pending'
            END AS oeff
        FROM public.platform_invitation pi
        WHERE v_can
          AND pi.issuer_identity_id = v_operator
    ),
    assigned AS (
        SELECT
            o.*,
            COALESCE(
                o.oidentity,
                (
                    SELECT a.oidentity
                    FROM own_inv a
                    WHERE a.oeff = 'accepted'
                      AND a.oidentity IS NOT NULL
                      AND a.oemail = o.oemail
                      AND a.oacc >= o.ocre
                    ORDER BY a.oacc ASC, a.oid ASC
                    LIMIT 1
                )
            ) AS pid
        FROM own_inv o
    ),
    vis AS (
        SELECT a.*
        FROM assigned a
        WHERE a.pid IS NULL
           OR EXISTS (SELECT 1 FROM reg r WHERE r.rid = a.pid)
    ),
    cons AS (
        SELECT
            ('consultant:' || r.rid::text) AS k,
            'consultant'::text AS kind,
            r.rid AS iid,
            r.rname AS dname,
            NULL::text AS mail,
            (CASE r.rstatus
                WHEN 'active' THEN 'consultant_active'
                ELSE 'consultant_deactivated'
            END)::text AS st,
            (array_agg(v.oid ORDER BY v.ocre DESC, v.oid DESC)
                FILTER (WHERE v.oid IS NOT NULL))[1] AS lid,
            (array_agg(v.oexp ORDER BY v.ocre DESC, v.oid DESC)
                FILTER (WHERE v.oid IS NOT NULL))[1] AS lexp,
            (CASE WHEN v_can THEN count(v.oid)::integer ELSE NULL::integer END) AS cnt,
            NULL::boolean AS cinv,
            NULL::boolean AS cdeact,
            r.rcreated AS sts,
            COALESCE(
                array_agg(v.oid) FILTER (WHERE v.oid IS NOT NULL),
                '{}'::uuid[]
            ) AS ids
        FROM reg r
        LEFT JOIN vis v ON v.pid = r.rid
        GROUP BY r.rid, r.rname, r.rstatus, r.rcreated
    ),
    inv AS (
        SELECT
            ('invite:' || ((array_agg(v.oid ORDER BY v.ocre DESC, v.oid DESC))[1])::text) AS k,
            'invited_person'::text AS kind,
            NULL::uuid AS iid,
            v.oemail::text AS dname,
            v.oemail::text AS mail,
            (CASE
                WHEN bool_or(v.oeff = 'pending') THEN 'invite_pending'
                WHEN (array_agg(v.oeff ORDER BY COALESCE(v.orev, v.oexp) DESC, v.ocre DESC, v.oid DESC))[1] = 'revoked'
                    THEN 'invite_revoked'
                WHEN (array_agg(v.oeff ORDER BY COALESCE(v.orev, v.oexp) DESC, v.ocre DESC, v.oid DESC))[1] = 'expired'
                    THEN 'invite_expired'
            END)::text AS st,
            (array_agg(v.oid ORDER BY v.ocre DESC, v.oid DESC))[1] AS lid,
            (array_agg(v.oexp ORDER BY v.ocre DESC, v.oid DESC))[1] AS lexp,
            count(v.oid)::integer AS cnt,
            NULL::boolean AS cinv,
            NULL::boolean AS cdeact,
            max(v.ocre) AS sts,
            array_agg(v.oid) AS ids
        FROM vis v
        WHERE v.pid IS NULL
        GROUP BY v.oemail
    )
    SELECT c.k, c.kind, c.iid, c.dname, c.mail, c.st, c.lid, c.lexp, c.cnt, c.cinv, c.cdeact, c.sts, c.ids
    FROM cons c
    UNION ALL
    SELECT n.k, n.kind, n.iid, n.dname, n.mail, n.st, n.lid, n.lexp, n.cnt, n.cinv, n.cdeact, n.sts, n.ids
    FROM inv n;
END
$function$;

REVOKE ALL ON FUNCTION public._consultant_directory_entries()
    FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.list_authorized_consultant_directory(
    p_status text DEFAULT NULL,
    p_page integer DEFAULT 1,
    p_page_size integer DEFAULT 20
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
DECLARE
    v_page integer := COALESCE(p_page, 1);
    v_page_size integer := COALESCE(p_page_size, 20);
    v_offset bigint;
    v_counts jsonb;
    v_total bigint;
    v_items jsonb;
BEGIN
    -- Autenticação e perfil de consultor ativo antes de qualquer validação de parâmetros.
    PERFORM 1 FROM public._consultant_directory_operator();

    IF p_status IS NOT NULL AND p_status NOT IN (
        'consultant_active',
        'consultant_deactivated',
        'invite_pending',
        'invite_revoked',
        'invite_expired'
    ) THEN
        RAISE EXCEPTION 'invalid_status'
            USING ERRCODE = '22023';
    END IF;

    IF v_page < 1 OR v_page_size < 1 OR v_page_size > 100 THEN
        RAISE EXCEPTION 'invalid_pagination'
            USING ERRCODE = '22023';
    END IF;

    v_offset := (v_page - 1)::bigint * v_page_size;

    SELECT
        jsonb_build_object(
            'consultant_active', count(*) FILTER (WHERE e.current_status = 'consultant_active'),
            'consultant_deactivated', count(*) FILTER (WHERE e.current_status = 'consultant_deactivated'),
            'invite_pending', count(*) FILTER (WHERE e.current_status = 'invite_pending'),
            'invite_revoked', count(*) FILTER (WHERE e.current_status = 'invite_revoked'),
            'invite_expired', count(*) FILTER (WHERE e.current_status = 'invite_expired')
        ),
        count(*) FILTER (WHERE p_status IS NULL OR e.current_status = p_status)
    INTO v_counts, v_total
    FROM public._consultant_directory_entries() e;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'entry_key', p.entry_key,
                'entry_kind', p.entry_kind,
                'identity_id', p.identity_id,
                'display_name', p.display_name,
                'email', p.email,
                'current_status', p.current_status,
                'latest_invitation_id', p.latest_invitation_id,
                'latest_invitation_expires_at', p.latest_invitation_expires_at,
                'authorized_invitation_count', p.authorized_invitation_count,
                'can_invite_consultants', p.can_invite_consultants,
                'can_deactivate_consultants', p.can_deactivate_consultants
            )
            ORDER BY p.sort_ts DESC, p.entry_key ASC
        ),
        '[]'::jsonb
    )
    INTO v_items
    FROM (
        SELECT e.*
        FROM public._consultant_directory_entries() e
        WHERE p_status IS NULL OR e.current_status = p_status
        ORDER BY e.sort_ts DESC, e.entry_key ASC
        LIMIT v_page_size
        OFFSET v_offset
    ) p;

    RETURN jsonb_build_object(
        'items', v_items,
        'page', v_page,
        'page_size', v_page_size,
        'total', v_total,
        'has_more', (v_offset + jsonb_array_length(v_items)) < v_total,
        'status_counts', v_counts
    );
END
$function$;

REVOKE ALL ON FUNCTION public.list_authorized_consultant_directory(text, integer, integer)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_authorized_consultant_directory(text, integer, integer)
    TO authenticated;

CREATE OR REPLACE FUNCTION public.get_authorized_consultant_directory_detail(
    p_entry_key text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
#variable_conflict use_column
DECLARE
    v_operator uuid;
    v_can boolean;
    v_kind text;
    v_target uuid;
    v_entry record;
    v_history jsonb := NULL::jsonb;
BEGIN
    SELECT o.operator_identity_id, o.operator_can_invite
    INTO v_operator, v_can
    FROM public._consultant_directory_operator() o;

    IF p_entry_key IS NULL
       OR p_entry_key !~ '^(consultant|invite):[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
        RAISE EXCEPTION 'invalid_entry_key'
            USING ERRCODE = '22023';
    END IF;

    v_kind := split_part(p_entry_key, ':', 1);
    v_target := split_part(p_entry_key, ':', 2)::uuid;

    IF v_kind = 'invite' AND NOT v_can THEN
        RAISE EXCEPTION 'inclusion_permission_required'
            USING ERRCODE = '42501';
    END IF;

    SELECT e.*
    INTO v_entry
    FROM public._consultant_directory_entries() e
    WHERE (v_kind = 'consultant' AND e.entry_kind = 'consultant' AND e.identity_id = v_target)
       OR (v_kind = 'invite' AND v_target = ANY (e.invitation_ids))
    LIMIT 1;

    IF NOT FOUND THEN
        IF v_kind = 'invite' THEN
            -- Inexistente ou de outro emissor: indistinguíveis, sem vazar metadados.
            RAISE EXCEPTION 'invitation_access_denied'
                USING ERRCODE = '42501';
        END IF;
        RETURN NULL;
    END IF;

    IF v_can THEN
        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', pi.id,
                    'invited_email', pi.invited_email,
                    'status', CASE
                        WHEN pi.status = 'accepted' THEN 'accepted'
                        WHEN pi.status = 'revoked' THEN 'revoked'
                        WHEN pi.status = 'expired'
                          OR (pi.status = 'pending' AND pi.expires_at <= now()) THEN 'expired'
                        ELSE 'pending'
                    END,
                    'expires_at', pi.expires_at,
                    'created_at', pi.created_at,
                    'accepted_at', pi.accepted_at,
                    'revoked_at', pi.revoked_at,
                    'link_generation', 1,
                    'last_link_generated_at', pi.created_at,
                    'events', '[]'::jsonb
                )
                ORDER BY pi.created_at DESC, pi.id DESC
            ),
            '[]'::jsonb
        )
        INTO v_history
        FROM public.platform_invitation pi
        WHERE pi.issuer_identity_id = v_operator
          AND pi.id = ANY (v_entry.invitation_ids);
    END IF;

    RETURN jsonb_build_object(
        'summary', jsonb_build_object(
            'entry_key', v_entry.entry_key,
            'entry_kind', v_entry.entry_kind,
            'identity_id', v_entry.identity_id,
            'display_name', v_entry.display_name,
            'email', v_entry.email,
            'current_status', v_entry.current_status,
            'latest_invitation_id', v_entry.latest_invitation_id,
            'latest_invitation_expires_at', v_entry.latest_invitation_expires_at,
            'authorized_invitation_count', v_entry.authorized_invitation_count,
            'can_invite_consultants', v_entry.can_invite_consultants,
            'can_deactivate_consultants', v_entry.can_deactivate_consultants
        ),
        'invitation_history', v_history,
        'lifecycle_history', NULL::jsonb,
        'permission_history', NULL::jsonb
    );
END
$function$;

REVOKE ALL ON FUNCTION public.get_authorized_consultant_directory_detail(text)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_authorized_consultant_directory_detail(text)
    TO authenticated;
