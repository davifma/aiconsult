import os
import pathlib
import shutil
import subprocess
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app


DB_CONTAINER = os.environ.get("SUPABASE_DB_CONTAINER", "supabase_db_vsm-local")
DOCKER = (
    os.environ.get("DOCKER_EXECUTABLE")
    or shutil.which("docker")
    or shutil.which("docker.exe")
)
REPO_VSM_ROOT = pathlib.Path(__file__).resolve().parents[4]
PLATFORM_INVITATIONS_RLS_SQL = (
    REPO_VSM_ROOT / "supabase" / "tests" / "platform_invitations_rls.sql"
)

ISSUER_SUB = "00000000-0000-4000-8000-00000000f201"
ISSUER_ID = "00000000-0000-4000-8000-00000000f301"
OTHER_CONSULTANT_ID = "00000000-0000-4000-8000-00000000f302"
RECIPIENT_SUB = "00000000-0000-4000-8000-00000000f203"
INVITATION_ID = "00000000-0000-4000-8000-00000000f401"


def _run_sql_file(path: pathlib.Path) -> str:
    if DOCKER is None:
        raise RuntimeError("Docker CLI is required to execute PostgreSQL RLS tests")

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
            "-U",
            "postgres",
            "-d",
            "postgres",
        ],
        input=path.read_text(encoding="utf-8"),
        text=True,
        capture_output=True,
        check=False,
        timeout=25,
    )
    assert result.returncode == 0, result.stderr or result.stdout
    return result.stdout


def test_platform_invitations_rls_and_postgres_invariants() -> None:
    """T027 Parcela A / T052 parcial: valida RLS, vinculação de destinatário, revogação, expiração e não-herança no PostgreSQL real."""
    output = _run_sql_file(PLATFORM_INVITATIONS_RLS_SQL)
    assert (
        "Platform invitation RLS, identity binding, revocation and expiration tests passed"
        in output
    )


def test_authorization_matrix_for_platform_invitations() -> None:
    """T030 parcial: valida decisões de autorização para listar, emitir e revogar convites de plataforma."""
    from app.security.authorization import (
        AuthorizationContext,
        PlatformInvitationAction,
        authorize_platform_invitation_action,
    )

    issuer = AuthorizationContext(
        identity_id=ISSUER_ID,
        is_active_consultant=True,
        can_invite_consultants=True,
    )
    other_with_perm = AuthorizationContext(
        identity_id=OTHER_CONSULTANT_ID,
        is_active_consultant=True,
        can_invite_consultants=True,
    )
    consultant_no_perm = AuthorizationContext(
        identity_id=OTHER_CONSULTANT_ID,
        is_active_consultant=True,
        can_invite_consultants=False,
    )
    non_consultant = AuthorizationContext(
        identity_id=OTHER_CONSULTANT_ID,
        is_active_consultant=False,
        can_invite_consultants=False,
    )

    assert (
        authorize_platform_invitation_action(
            issuer, PlatformInvitationAction.LIST
        ).allowed
        is True
    )
    assert (
        authorize_platform_invitation_action(
            issuer, PlatformInvitationAction.ISSUE
        ).allowed
        is True
    )
    assert (
        authorize_platform_invitation_action(
            issuer,
            PlatformInvitationAction.REVOKE,
            issuer_identity_id=ISSUER_ID,
        ).allowed
        is True
    )

    # Outro consultor (mesmo com permissão adicional) NÃO pode revogar convite de outro emissor (FR-031)
    non_issuer_revoke = authorize_platform_invitation_action(
        other_with_perm,
        PlatformInvitationAction.REVOKE,
        issuer_identity_id=ISSUER_ID,
    )
    assert non_issuer_revoke.allowed is False
    assert non_issuer_revoke.reason == "invitation_issuer_required"

    # Consultor sem permissão adicional NÃO pode listar, emitir ou revogar (AC8, FR-031A)
    for action in (
        PlatformInvitationAction.LIST,
        PlatformInvitationAction.ISSUE,
        PlatformInvitationAction.REVOKE,
    ):
        decision = authorize_platform_invitation_action(
            consultant_no_perm,
            action,
            issuer_identity_id=OTHER_CONSULTANT_ID,
        )
        assert decision.allowed is False
        assert decision.reason == "inclusion_permission_required"

    # Não-consultor é negado
    non_consultant_decision = authorize_platform_invitation_action(
        non_consultant, PlatformInvitationAction.ISSUE
    )
    assert non_consultant_decision.allowed is False
    assert non_consultant_decision.reason == "consultant_profile_required"


def _configure_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://127.0.0.1:54321")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.setenv("VSM_SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role-secret")


def test_platform_invitations_require_authentication(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    client = TestClient(app)

    assert client.get("/api/invitations/platform").status_code == 401
    assert (
        client.post(
            "/api/invitations/platform",
            json={"invited_email": "novo@vsm.invalid", "expires_in_hours": 72},
        ).status_code
        == 401
    )
    assert (
        client.post(f"/api/invitations/platform/{INVITATION_ID}/revoke").status_code
        == 401
    )
    assert (
        client.post(
            "/api/invitations/platform/accept", json={"token": "a" * 32}
        ).status_code
        == 401
    )


def test_platform_invitations_denied_without_inclusion_permission(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": ISSUER_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(
                200,
                json={
                    "identity": {
                        "id": OTHER_CONSULTANT_ID,
                        "email": "semperm@vsm.invalid",
                        "display_name": "Consultor Sem Permissão",
                        "locale": "pt-BR",
                    },
                    "is_consultant": True,
                    "can_invite_consultants": False,
                    "setup_available": False,
                },
            )
        raise AssertionError(f"Unexpected RPC call without permission: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    headers = {"Authorization": "Bearer user-access-token"}

    list_resp = client.get("/api/invitations/platform", headers=headers)
    assert list_resp.status_code == 403
    assert list_resp.json()["detail"] == "inclusion_permission_required"

    create_resp = client.post(
        "/api/invitations/platform",
        headers=headers,
        json={"invited_email": "novo@vsm.invalid", "expires_in_hours": 72},
    )
    assert create_resp.status_code == 403
    assert create_resp.json()["detail"] == "inclusion_permission_required"

    revoke_resp = client.post(
        f"/api/invitations/platform/{INVITATION_ID}/revoke", headers=headers
    )
    assert revoke_resp.status_code == 403
    assert revoke_resp.json()["detail"] == "inclusion_permission_required"


def test_platform_invitations_issue_list_revoke_preview_and_accept_without_service_role(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    seen_auth_headers: list[str] = []
    created_token_hashes: list[str] = []

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": ISSUER_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        headers = kwargs.get("headers", {})
        auth_header = headers.get("Authorization", "")
        apikey = headers.get("apikey", "")
        seen_auth_headers.append(auth_header)
        assert "synthetic-service-role-secret" not in auth_header
        assert "synthetic-service-role-secret" not in apikey

        payload = kwargs.get("json", {})
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(
                200,
                json={
                    "identity": {
                        "id": ISSUER_ID,
                        "email": "emissor@vsm.invalid",
                        "display_name": "Emissor Autorizado",
                        "locale": "pt-BR",
                    },
                    "is_consultant": True,
                    "can_invite_consultants": True,
                    "setup_available": False,
                },
            )
        if url.endswith("/rpc/create_platform_invitation"):
            assert len(payload["p_token_hash"]) == 64
            created_token_hashes.append(payload["p_token_hash"])
            return httpx.Response(
                200,
                json={
                    "id": INVITATION_ID,
                    "invited_email": payload["p_invited_email"],
                    "status": "pending",
                    "expires_at": "2026-12-14T22:00:00+00:00",
                    "created_at": "2026-12-11T22:00:00+00:00",
                    "accepted_at": None,
                    "revoked_at": None,
                },
            )
        if url.endswith("/rpc/list_platform_invitations"):
            return httpx.Response(
                200,
                json=[
                    {
                        "id": INVITATION_ID,
                        "invited_email": "convidado@vsm.invalid",
                        "status": "pending",
                        "expires_at": "2026-12-14T22:00:00+00:00",
                        "created_at": "2026-12-11T22:00:00+00:00",
                        "accepted_at": None,
                        "revoked_at": None,
                    }
                ],
            )
        if url.endswith("/rpc/preview_platform_invitation"):
            return httpx.Response(
                200,
                json={
                    "valid": True,
                    "status": "pending",
                    "invited_email_hint": "c***@vsm.invalid",
                    "expires_at": "2026-12-14T22:00:00+00:00",
                },
            )
        if url.endswith("/rpc/accept_platform_invitation"):
            return httpx.Response(
                200,
                json={
                    "status": "accepted",
                    "invitation_id": INVITATION_ID,
                    "is_consultant": True,
                    "can_invite_consultants": False,
                },
            )
        if url.endswith("/rpc/revoke_platform_invitation"):
            return httpx.Response(
                200,
                json={
                    "id": INVITATION_ID,
                    "invited_email": "convidado@vsm.invalid",
                    "status": "revoked",
                    "expires_at": "2026-12-14T22:00:00+00:00",
                    "created_at": "2026-12-11T22:00:00+00:00",
                    "accepted_at": None,
                    "revoked_at": "2026-12-11T22:10:00+00:00",
                },
            )
        raise AssertionError(f"Unexpected RPC URL: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-issuer-token"}

    # Emissão retorna invitation_token único e envia apenas SHA-256 ao banco
    create_resp = client.post(
        "/api/invitations/platform",
        headers=headers,
        json={"invited_email": "Convidado@VSM.Invalid", "expires_in_hours": 72},
    )
    assert create_resp.status_code == 201
    created_body = create_resp.json()
    assert created_body["invited_email"] == "convidado@vsm.invalid"
    assert created_body["status"] == "pending"
    assert isinstance(created_body["invitation_token"], str)
    assert len(created_body["invitation_token"]) >= 32
    assert created_body["invitation_token"] != created_token_hashes[0]

    # Listagem nunca expõe token
    list_resp = client.get("/api/invitations/platform", headers=headers)
    assert list_resp.status_code == 200
    items = list_resp.json()["items"]
    assert len(items) == 1
    assert "invitation_token" not in items[0]
    assert "token_hash" not in items[0]

    # Preview público (sem Bearer) retorna dica mascarada
    preview_resp = client.post(
        "/api/invitations/platform/preview",
        json={"token": created_body["invitation_token"]},
    )
    assert preview_resp.status_code == 200
    assert preview_resp.json()["valid"] is True
    assert preview_resp.json()["invited_email_hint"] == "c***@vsm.invalid"

    # Aceitação autenticada
    accept_resp = client.post(
        "/api/invitations/platform/accept",
        headers={"Authorization": "Bearer synthetic-recipient-token"},
        json={"token": created_body["invitation_token"]},
    )
    assert accept_resp.status_code == 200
    assert accept_resp.json()["is_consultant"] is True
    assert accept_resp.json()["can_invite_consultants"] is False

    # Revogação pelo emissor
    revoke_resp = client.post(
        f"/api/invitations/platform/{INVITATION_ID}/revoke",
        headers=headers,
    )
    assert revoke_resp.status_code == 200
    assert revoke_resp.json()["status"] == "revoked"

    assert any("synthetic-issuer-token" in h for h in seen_auth_headers)
    assert any("synthetic-recipient-token" in h for h in seen_auth_headers)


def test_platform_invitations_validation_and_conflict_mapping(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": RECIPIENT_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/accept_platform_invitation"):
            return httpx.Response(
                409,
                json={"code": "23505", "message": "invitation_already_accepted"},
            )
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(
                200,
                json={
                    "identity": {
                        "id": ISSUER_ID,
                        "email": "emissor@vsm.invalid",
                        "display_name": "Emissor",
                        "locale": "pt-BR",
                    },
                    "is_consultant": True,
                    "can_invite_consultants": True,
                    "setup_available": False,
                },
            )
        if url.endswith("/rpc/revoke_platform_invitation"):
            return httpx.Response(
                409,
                json={"code": "23505", "message": "invitation_expired"},
            )
        raise AssertionError(f"Unexpected RPC URL: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-token"}

    # Validação de e-mail e validade fora dos limites (422)
    assert (
        client.post(
            "/api/invitations/platform",
            headers=headers,
            json={"invited_email": "nao-e-email", "expires_in_hours": 72},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/invitations/platform",
            headers=headers,
            json={"invited_email": "ok@vsm.invalid", "expires_in_hours": 0},
        ).status_code
        == 422
    )

    # Conflito ao tentar reutilizar convite aceito -> 409 com código específico
    accept_conflict = client.post(
        "/api/invitations/platform/accept",
        headers=headers,
        json={"token": "x" * 32},
    )
    assert accept_conflict.status_code == 409
    assert accept_conflict.json()["detail"] == "invitation_already_accepted"

    # Conflito ao tentar revogar convite expirado -> 409 com código específico
    revoke_conflict = client.post(
        f"/api/invitations/platform/{INVITATION_ID}/revoke",
        headers=headers,
    )
    assert revoke_conflict.status_code == 409
    assert revoke_conflict.json()["detail"] == "invitation_expired"


def test_platform_invitations_security_review_regressions_l3_l8_m1(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    post_mode = {"mode": "deactivated"}

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": RECIPIENT_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if post_mode["mode"] == "deactivated" and url.endswith("/rpc/accept_platform_invitation"):
            return httpx.Response(
                409,
                json={"code": "23505", "message": "deactivated_consultant_requires_reactivation"},
            )
        if post_mode["mode"] == "rpc_401" and url.endswith("/rpc/accept_platform_invitation"):
            return httpx.Response(401, json={"message": "JWT expired"})
        if post_mode["mode"] == "identity_unavailable" and url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(403, json={"code": "42501", "message": "Identity is not available"})
        raise AssertionError(f"Unexpected RPC URL: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-token"}

    # L8: booleano JSON não pode ser coagido silenciosamente para 1 hora
    bool_expiry = client.post(
        "/api/invitations/platform",
        headers=headers,
        json={"invited_email": "ok@vsm.invalid", "expires_in_hours": True},
    )
    assert bool_expiry.status_code == 422

    # M1: conflito de consultor desativado preserva detalhe específico
    deactivated_resp = client.post(
        "/api/invitations/platform/accept",
        headers=headers,
        json={"token": "x" * 32},
    )
    assert deactivated_resp.status_code == 409
    assert deactivated_resp.json()["detail"] == "deactivated_consultant_requires_reactivation"

    # L3: 401 no PostgREST retorna 401 (não 503)
    post_mode["mode"] = "rpc_401"
    rpc_401 = client.post(
        "/api/invitations/platform/accept",
        headers=headers,
        json={"token": "x" * 32},
    )
    assert rpc_401.status_code == 401
    assert rpc_401.json()["detail"] == "invalid_session"

    # L3: 'Identity is not available' retorna identity_unavailable (não inclusion_permission_required)
    post_mode["mode"] = "identity_unavailable"
    identity_err = client.get("/api/invitations/platform", headers=headers)
    assert identity_err.status_code == 403
    assert identity_err.json()["detail"] == "identity_unavailable"
