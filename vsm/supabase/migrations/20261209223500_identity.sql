CREATE TABLE public."identity" (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_subject text NOT NULL UNIQUE,
    email text,
    display_name text,
    status text NOT NULL DEFAULT 'active'
        CONSTRAINT identity_status_check
        CHECK (status IN ('active', 'deactivated', 'deleted')),
    locale text NOT NULL DEFAULT 'pt-BR',
    region text,
    timezone text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);

CREATE TABLE public.user_locale_preference (
    identity_id uuid PRIMARY KEY
        REFERENCES public."identity" (id),
    language text NOT NULL DEFAULT 'pt-BR',
    region text,
    timezone text,
    date_format text,
    number_format text,
    currency_format text
);

ALTER TABLE public."identity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locale_preference ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."identity" FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.user_locale_preference FROM PUBLIC, anon, authenticated, service_role;
