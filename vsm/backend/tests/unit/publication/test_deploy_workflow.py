"""Validação estrutural dos artefatos de publicação controlada (T145, T147, T148, T149)."""

import os
import pathlib
import shutil
import subprocess

REPO_ROOT = pathlib.Path(__file__).resolve().parents[5]
VSM_ROOT = REPO_ROOT / "vsm"
DEPLOY_WORKFLOW = REPO_ROOT / ".github" / "workflows" / "vsm-deploy.yml"
RUNBOOK = VSM_ROOT / "docs" / "online-deployment-runbook.md"
CONTROLS_DOC = VSM_ROOT / "docs" / "restricted-experimentation-controls.md"
DELETE_SQL = VSM_ROOT / "scripts" / "publication" / "revoke_or_delete_restricted_account.sql"
DB_CONTAINER = os.getenv("SUPABASE_DB_CONTAINER", "supabase_db_vsm-local")
DOCKER = (
    os.getenv("DOCKER_EXECUTABLE")
    or shutil.which("docker")
    or shutil.which("docker.exe")
)


def test_controlled_deploy_workflow_enforces_mandatory_gates() -> None:
    assert DEPLOY_WORKFLOW.is_file(), "vsm-deploy.yml must exist (T147)"
    text = DEPLOY_WORKFLOW.read_text(encoding="utf-8")

    assert "workflow_dispatch:" in text
    assert "environment: online-restricted" in text
    assert "vsm-ci.yml/runs" in text
    assert "vsm/scripts/security/secret_scan.py" in text
    assert "vsm/scripts/publication/check_free_limits.py --require-explicit-env" in text
    assert "VSM_GATE_NORTHFLANK_PLAN:" in text
    assert "db push" in text
    assert "db reset" not in text
    assert "vsm/scripts/publication/smoke_online.py" in text

    ci_workflow = (REPO_ROOT / ".github" / "workflows" / "vsm-ci.yml").read_text(encoding="utf-8")
    assert "workflow_dispatch:" in ci_workflow
    assert ".github/workflows/vsm-deploy.yml" in ci_workflow


def test_runbook_and_restricted_controls_cover_nfr017f_and_m3() -> None:
    assert RUNBOOK.is_file(), "online-deployment-runbook.md must exist (T145)"
    assert CONTROLS_DOC.is_file(), "restricted-experimentation-controls.md must exist (T149)"
    assert DELETE_SQL.is_file(), "revoke_or_delete_restricted_account.sql must exist (T149)"

    runbook_text = RUNBOOK.read_text(encoding="utf-8")
    assert "VSM_INITIAL_CONSULTANT_CODE" in runbook_text
    assert "expand-and-contract" in runbook_text
    assert "nf-compute-20" in runbook_text
    assert "VSM_CORS_ALLOWED_ORIGINS" in runbook_text
    assert "Confirm email = ON" in runbook_text

    controls_text = CONTROLS_DOC.read_text(encoding="utf-8")
    assert "NFR-017F" in controls_text
    assert "Política Provisória de Retenção" in controls_text
    assert "revoke_or_delete_restricted_account.sql" in controls_text
    assert "DP-001" in controls_text and "DP-002" in controls_text and "DP-003" in controls_text

    sql_text = DELETE_SQL.read_text(encoding="utf-8")
    assert "last active inclusion_permission holder" in sql_text
    assert "remaining_identity_rows=0" in sql_text


def test_restricted_account_deletion_script_executes_cleanly_in_rollback_transaction() -> None:
    """Valida em PostgreSQL real (com ROLLBACK integral) o procedimento de exclusão de T149,
    incluindo participante com histórico de permission_grant e autoria de jornada (Codex P2-2)."""
    assert DOCKER is not None
    raw_sql = DELETE_SQL.read_text(encoding="utf-8")
    assert "\nCOMMIT;" in raw_sql

    body_without_tx = raw_sql.replace("BEGIN;", "", 1).rsplit("COMMIT;", 1)[0]
    synthetic_sub = "00000000-0000-4000-8000-00000000d999"
    peer_sub = "00000000-0000-4000-8000-00000000d998"
    test_script = f"""
BEGIN;
INSERT INTO public."identity" (auth_subject, email, display_name, status)
VALUES
  ('{synthetic_sub}', 'exclusao.t149@vsm.invalid', 'Participante Sintético T149', 'active'),
  ('{peer_sub}', 'colega.t149@vsm.invalid', 'Colega Sintético T149', 'active');
INSERT INTO public.user_locale_preference (identity_id, language)
SELECT id, 'pt-BR' FROM public."identity" WHERE auth_subject IN ('{synthetic_sub}', '{peer_sub}');
INSERT INTO public.consultant_registration (identity_id, status)
SELECT id, 'active' FROM public."identity" WHERE auth_subject IN ('{synthetic_sub}', '{peer_sub}');
INSERT INTO public.inclusion_permission (identity_id, status, current_grantor_id)
SELECT id, 'active', NULL FROM public."identity" WHERE auth_subject = '{peer_sub}';
INSERT INTO public.permission_grant (grantor_identity_id, grantee_identity_id, permission_kind, status)
SELECT
  (SELECT id FROM public."identity" WHERE auth_subject = '{peer_sub}'),
  (SELECT id FROM public."identity" WHERE auth_subject = '{synthetic_sub}'),
  'inclusion_consultants',
  'active';
INSERT INTO public.client (id, name, status)
VALUES ('00000000-0000-4000-8000-00000000c999', 'Cliente Sintético T149', 'active');
INSERT INTO public.client_consultant (client_id, identity_id)
SELECT '00000000-0000-4000-8000-00000000c999', id
FROM public."identity" WHERE auth_subject IN ('{synthetic_sub}', '{peer_sub}');
INSERT INTO public.journey (id, client_id, name, status, created_by_consultant_id)
VALUES (
  '00000000-0000-4000-8000-00000000a999',
  '00000000-0000-4000-8000-00000000c999',
  'Jornada Sintética T149',
  'active',
  (SELECT id FROM public."identity" WHERE auth_subject = '{synthetic_sub}')
);
INSERT INTO public.participation (journey_id, identity_id, profile, status)
SELECT '00000000-0000-4000-8000-00000000a999', id, 'consultoria', 'active'
FROM public."identity" WHERE auth_subject IN ('{synthetic_sub}', '{peer_sub}');
{body_without_tx}
ROLLBACK;
"""
    result = subprocess.run(
        [
            DOCKER,
            "exec",
            "-i",
            DB_CONTAINER,
            "psql",
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-v",
            f"target_auth_subject={synthetic_sub}",
            "-v",
            "action_mode=delete",
            "-U",
            "postgres",
            "-d",
            "postgres",
        ],
        input=test_script,
        text=True,
        capture_output=True,
        check=False,
        timeout=20,
    )
    assert result.returncode == 0, result.stderr or result.stdout
    combined = (result.stdout or "") + "\n" + (result.stderr or "")
    assert "AUDIT_SUMMARY mode=delete" in combined
    assert "remaining_identity_rows=0" in combined
