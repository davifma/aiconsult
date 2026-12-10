CREATE OR REPLACE FUNCTION public.handle_auth_user_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    created_identity_id uuid;
BEGIN
    INSERT INTO public."identity" (auth_subject, email, display_name)
    VALUES (
        NEW.id::text,
        NEW.email,
        NULLIF(NEW.raw_user_meta_data ->> 'display_name', '')
    )
    ON CONFLICT (auth_subject) DO UPDATE
        SET email = EXCLUDED.email
    RETURNING id INTO created_identity_id;

    INSERT INTO public.user_locale_preference (identity_id, language)
    VALUES (created_identity_id, 'pt-BR')
    ON CONFLICT (identity_id) DO NOTHING;

    RETURN NEW;
END
$function$;
