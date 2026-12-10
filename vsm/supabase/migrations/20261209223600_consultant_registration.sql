CREATE TABLE public.consultant_registration (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    identity_id uuid NOT NULL UNIQUE
        REFERENCES public."identity" (id),
    status text NOT NULL DEFAULT 'active'
        CONSTRAINT consultant_registration_status_check
        CHECK (status IN ('active', 'deactivated', 'deleted')),
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.consultant_registration ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.consultant_registration FROM PUBLIC, anon, authenticated, service_role;
