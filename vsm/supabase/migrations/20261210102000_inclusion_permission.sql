CREATE TABLE public.inclusion_permission (
    identity_id uuid PRIMARY KEY
        REFERENCES public."identity" (id),
    status text NOT NULL DEFAULT 'active'
        CONSTRAINT inclusion_permission_status_check
        CHECK (status IN ('active', 'revoked')),
    current_grantor_id uuid
        REFERENCES public."identity" (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    CONSTRAINT inclusion_permission_not_self_granted
        CHECK (current_grantor_id IS NULL OR current_grantor_id <> identity_id)
);

CREATE TABLE public.permission_grant (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    grantor_identity_id uuid
        REFERENCES public."identity" (id),
    grantee_identity_id uuid NOT NULL
        REFERENCES public."identity" (id),
    permission_kind text NOT NULL DEFAULT 'inclusion_consultants'
        CONSTRAINT permission_grant_kind_check
        CHECK (permission_kind = 'inclusion_consultants'),
    status text NOT NULL DEFAULT 'active'
        CONSTRAINT permission_grant_status_check
        CHECK (status IN ('active', 'revoked')),
    granted_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    cascade_root_grant_id uuid
        REFERENCES public.permission_grant (id),
    revoked_reason text,
    CONSTRAINT permission_grant_not_self_granted
        CHECK (grantor_identity_id IS NULL OR grantor_identity_id <> grantee_identity_id),
    CONSTRAINT permission_grant_revocation_timestamp_check
        CHECK (
            (status = 'active' AND revoked_at IS NULL)
            OR (status = 'revoked' AND revoked_at IS NOT NULL)
        )
);

CREATE UNIQUE INDEX permission_grant_one_active_per_identity
    ON public.permission_grant (grantee_identity_id)
    WHERE status = 'active';

CREATE UNIQUE INDEX permission_grant_single_active_origin
    ON public.permission_grant (permission_kind)
    WHERE status = 'active' AND grantor_identity_id IS NULL;

REVOKE ALL ON TABLE public.inclusion_permission
    FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.permission_grant
    FROM PUBLIC, anon, authenticated, service_role;
