import os
import shutil
import subprocess


DB_CONTAINER = os.environ.get("SUPABASE_DB_CONTAINER", "supabase_db_vsm-local")
DOCKER = os.environ.get("DOCKER_EXECUTABLE") or shutil.which("docker") or shutil.which(
    "docker.exe"
)


def run_sql(sql: str) -> str:
    if DOCKER is None:
        raise RuntimeError("Docker CLI is required to test the local Supabase schema")

    result = subprocess.run(
        [
            DOCKER,
            "exec",
            "-i",
            DB_CONTAINER,
            "psql",
            "-X",
            "-A",
            "-t",
            "-v",
            "ON_ERROR_STOP=1",
            "-U",
            "postgres",
            "-d",
            "postgres",
        ],
        input=sql,
        text=True,
        capture_output=True,
        check=False,
        timeout=20,
    )
    assert result.returncode == 0, result.stderr or result.stdout
    return result.stdout.strip()


def test_identity_and_locale_preference_match_data_model() -> None:
    columns = run_sql(
        """
        SELECT table_name || '.' || column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name IN ('identity', 'user_locale_preference')
        ORDER BY table_name, ordinal_position;
        """
    ).splitlines()

    assert {
        "identity.id",
        "identity.auth_subject",
        "identity.email",
        "identity.display_name",
        "identity.status",
        "identity.locale",
        "identity.region",
        "identity.timezone",
        "identity.created_at",
        "identity.updated_at",
        "identity.deleted_at",
        "user_locale_preference.identity_id",
        "user_locale_preference.language",
        "user_locale_preference.region",
        "user_locale_preference.timezone",
        "user_locale_preference.date_format",
        "user_locale_preference.number_format",
        "user_locale_preference.currency_format",
    }.issubset(set(columns))


def test_consultant_registration_is_distinct_and_optional() -> None:
    columns = run_sql(
        """
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'consultant_registration'
        ORDER BY ordinal_position;
        """
    ).splitlines()
    assert {"id", "identity_id", "status", "created_at"}.issubset(set(columns))
    assert not {"profile", "permission_kind", "grantor_identity_id"}.intersection(columns)

    run_sql(
        """
        BEGIN;
        INSERT INTO public."identity" (id, auth_subject, status)
        VALUES
          ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000101', 'active'),
          ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000102', 'active');
        INSERT INTO public.consultant_registration (id, identity_id, status)
        VALUES (
          '00000000-0000-4000-8000-000000000021',
          '00000000-0000-4000-8000-000000000011',
          'active'
        );
        INSERT INTO public.user_locale_preference (identity_id, language)
        VALUES ('00000000-0000-4000-8000-000000000011', 'pt-BR');
        DO $$
        BEGIN
          IF (SELECT count(*) FROM public."identity") <> 2 THEN
            RAISE EXCEPTION 'Both identities must persist independently';
          END IF;
          IF (SELECT count(*) FROM public.consultant_registration) <> 1 THEN
            RAISE EXCEPTION 'Consultant registration must be optional and distinct';
          END IF;
          IF NOT EXISTS (
            SELECT 1
            FROM public.consultant_registration
            WHERE identity_id = '00000000-0000-4000-8000-000000000011'
          ) THEN
            RAISE EXCEPTION 'The consultant registration must reference its identity';
          END IF;
          IF (SELECT count(*) FROM public.user_locale_preference) <> 1 THEN
            RAISE EXCEPTION 'Locale preference must be independently optional';
          END IF;
        END
        $$;
        ROLLBACK;
        """
    )


def test_identity_and_registration_constraints_reject_invalid_values() -> None:
    run_sql(
        """
        BEGIN;
        INSERT INTO public."identity" (id, auth_subject, status)
        VALUES ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000201', 'active');

        DO $$
        DECLARE
          rejected boolean := false;
        BEGIN
          BEGIN
            INSERT INTO public."identity" (id, auth_subject, status)
            VALUES ('00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000201', 'active');
          EXCEPTION WHEN unique_violation THEN
            rejected := true;
          END;
          IF NOT rejected THEN
            RAISE EXCEPTION 'Duplicate auth_subject must be rejected';
          END IF;

          rejected := false;
          BEGIN
            INSERT INTO public."identity" (id, auth_subject, status)
            VALUES ('00000000-0000-4000-8000-000000000033', '00000000-0000-4000-8000-000000000203', 'invalid');
          EXCEPTION WHEN check_violation THEN
            rejected := true;
          END;
          IF NOT rejected THEN
            RAISE EXCEPTION 'Invalid identity status must be rejected';
          END IF;

          INSERT INTO public.consultant_registration (id, identity_id, status)
          VALUES (
            '00000000-0000-4000-8000-000000000041',
            '00000000-0000-4000-8000-000000000031',
            'active'
          );

          rejected := false;
          BEGIN
            INSERT INTO public.consultant_registration (id, identity_id, status)
            VALUES (
              '00000000-0000-4000-8000-000000000042',
              '00000000-0000-4000-8000-000000000031',
              'active'
            );
          EXCEPTION WHEN unique_violation THEN
            rejected := true;
          END;
          IF NOT rejected THEN
            RAISE EXCEPTION 'An identity must have at most one consultant registration';
          END IF;

          rejected := false;
          BEGIN
            INSERT INTO public.consultant_registration (id, identity_id, status)
            VALUES (
              '00000000-0000-4000-8000-000000000043',
              '00000000-0000-4000-8000-000000000031',
              'invalid'
            );
          EXCEPTION WHEN check_violation THEN
            rejected := true;
          END;
          IF NOT rejected THEN
            RAISE EXCEPTION 'Invalid consultant registration status must be rejected';
          END IF;

          rejected := false;
          BEGIN
            INSERT INTO public.consultant_registration (id, identity_id, status)
            VALUES (
              '00000000-0000-4000-8000-000000000044',
              '00000000-0000-4000-8000-000000000099',
              'active'
            );
          EXCEPTION WHEN foreign_key_violation THEN
            rejected := true;
          END;
          IF NOT rejected THEN
            RAISE EXCEPTION 'Consultant registration must reference an existing identity';
          END IF;
        END
        $$;

        ROLLBACK;
        """
    )
