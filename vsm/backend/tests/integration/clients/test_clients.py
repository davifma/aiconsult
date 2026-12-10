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
CLIENTS_RLS_SQL = REPO_VSM_ROOT / "supabase" / "tests" / "clients_rls.sql"

CONSULTANT_A_SUB = "00000000-0000-4000-8000-00000000c101"
CONSULTANT_A_ID = "00000000-0000-4000-8000-00000000c001"
CONSULTANT_B_ID = "00000000-0000-4000-8000-00000000c002"
CLIENT_ALPHA_ID = "00000000-0000-4000-8000-00000000d001"
CLIENT_BETA_ID = "00000000-0000-4000-8000-00000000d002"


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


def test_clients_rls_and_postgres_isolation() -> None:
    """T059 / T024 Parcela A: valida schema client/client_consultant, RLS e isolamento real no PostgreSQL."""
    output = _run_sql_file(CLIENTS_RLS_SQL)
    assert "Client isolation and RLS tests passed" in output


def test_authorization_module_enforces_client_isolation_without_inclusion_privilege() -> None:
    """T030 Parcela A: valida regra pura de autorização identidade+consultor+cliente sem vazamento por inclusion_permission."""
    from app.security.authorization import (
        AuthorizationContext,
        ClientAction,
        authorize_client_action,
    )

    consultant_a_with_invite = AuthorizationContext(
        identity_id=CONSULTANT_A_ID,
        is_active_consultant=True,
        can_invite_consultants=True,
        authorized_client_ids=frozenset({CLIENT_ALPHA_ID}),
    )
    non_consultant = AuthorizationContext(
        identity_id=CONSULTANT_B_ID,
        is_active_consultant=False,
        can_invite_consultants=False,
        authorized_client_ids=frozenset({CLIENT_ALPHA_ID}),
    )

    assert authorize_client_action(consultant_a_with_invite, ClientAction.LIST).allowed is True
    assert authorize_client_action(consultant_a_with_invite, ClientAction.CREATE).allowed is True
    assert (
        authorize_client_action(
            consultant_a_with_invite, ClientAction.READ, client_id=CLIENT_ALPHA_ID
        ).allowed
        is True
    )
    assert (
        authorize_client_action(
            consultant_a_with_invite, ClientAction.UPDATE, client_id=CLIENT_ALPHA_ID
        ).allowed
        is True
    )

    # Permissão adicional de incluir consultores NÃO concede acesso a cliente de outro consultor
    cross_read = authorize_client_action(
        consultant_a_with_invite, ClientAction.READ, client_id=CLIENT_BETA_ID
    )
    assert cross_read.allowed is False
    assert cross_read.reason == "client_access_denied"

    cross_update = authorize_client_action(
        consultant_a_with_invite, ClientAction.UPDATE, client_id=CLIENT_BETA_ID
    )
    assert cross_update.allowed is False
    assert cross_update.reason == "client_access_denied"

    # Usuário sem perfil Consultoria ativo é sempre bloqueado
    non_consultant_create = authorize_client_action(non_consultant, ClientAction.CREATE)
    assert non_consultant_create.allowed is False
    assert non_consultant_create.reason == "consultant_profile_required"

    non_consultant_read = authorize_client_action(
        non_consultant, ClientAction.READ, client_id=CLIENT_ALPHA_ID
    )
    assert non_consultant_read.allowed is False
    assert non_consultant_read.reason == "consultant_profile_required"


def _set_supabase_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://supabase.invalid")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.delenv("VSM_SUPABASE_SERVICE_ROLE_KEY", raising=False)


def _mock_auth_and_rpc(
    monkeypatch: pytest.MonkeyPatch,
    *,
    is_consultant: bool = True,
    can_invite_consultants: bool = True,
    rpc_handlers: dict[str, Any] | None = None,
) -> list[tuple[str, dict[str, str], dict[str, Any]]]:
    calls: list[tuple[str, dict[str, str], dict[str, Any]]] = []
    handlers = rpc_handlers or {}

    def fake_get(url: str, headers: dict[str, str], timeout: float) -> httpx.Response:
        assert url == "http://supabase.invalid/auth/v1/user"
        assert headers["apikey"] == "synthetic-anon-key"
        return httpx.Response(200, json={"id": CONSULTANT_A_SUB})

    def fake_post(
        url: str, headers: dict[str, str], json: dict[str, Any], timeout: float
    ) -> httpx.Response:
        fn_name = url.rsplit("/rpc/", maxsplit=1)[-1]
        calls.append((fn_name, headers, json))
        if fn_name == "current_consultant_status":
            return httpx.Response(
                200,
                json={
                    "identity": {
                        "id": CONSULTANT_A_ID,
                        "email": "consultant-a@example.invalid",
                        "display_name": "Consultor A Sintético",
                        "locale": "pt-BR",
                    },
                    "is_consultant": is_consultant,
                    "can_invite_consultants": can_invite_consultants,
                    "setup_available": False,
                },
            )
        if fn_name in handlers:
            handler = handlers[fn_name]
            return handler(json, headers)
        raise AssertionError(f"Unexpected RPC call: {fn_name}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)
    return calls


def test_clients_endpoints_require_authentication(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_supabase_env(monkeypatch)
    client = TestClient(app)

    assert client.get("/api/clients").status_code == 401
    assert client.post("/api/clients", json={"name": "Cliente Teste"}).status_code == 401
    assert client.get(f"/api/clients/{CLIENT_ALPHA_ID}").status_code == 401
    assert (
        client.patch(f"/api/clients/{CLIENT_ALPHA_ID}", json={"name": "Atualizado"}).status_code
        == 401
    )


def test_clients_endpoints_reject_non_consultant_user(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(monkeypatch, is_consultant=False, can_invite_consultants=False)
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-user-token"}

    list_res = client.get("/api/clients", headers=headers)
    assert list_res.status_code == 403
    assert list_res.json()["detail"] == "consultant_profile_required"

    create_res = client.post("/api/clients", json={"name": "Cliente Indevido"}, headers=headers)
    assert create_res.status_code == 403
    assert create_res.json()["detail"] == "consultant_profile_required"


def test_clients_crud_authorized_flow_uses_user_token_without_service_role(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _set_supabase_env(monkeypatch)
    sample_client = {
        "id": CLIENT_ALPHA_ID,
        "name": "Indústria Alpha Sintética",
        "status": "active",
        "created_at": "2026-12-10T17:00:00+00:00",
        "updated_at": "2026-12-10T17:00:00+00:00",
    }
    updated_client = {
        **sample_client,
        "name": "Indústria Alpha Revisada",
        "status": "inactive",
        "updated_at": "2026-12-10T17:05:00+00:00",
    }

    calls = _mock_auth_and_rpc(
        monkeypatch,
        rpc_handlers={
            "create_authorized_client": lambda payload, _h: httpx.Response(200, json=sample_client),
            "list_authorized_clients": lambda _p, _h: httpx.Response(200, json=[sample_client]),
            "get_authorized_client": lambda payload, _h: (
                httpx.Response(200, json=sample_client)
                if payload["p_client_id"] == CLIENT_ALPHA_ID
                else httpx.Response(403, json={"code": "42501", "message": "Client access denied"})
            ),
            "update_authorized_client": lambda payload, _h: httpx.Response(
                200, json=updated_client
            ),
        },
    )
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    create_res = client.post(
        "/api/clients",
        json={"name": "  Indústria Alpha Sintética  "},
        headers=headers,
    )
    assert create_res.status_code == 201
    assert create_res.json()["id"] == CLIENT_ALPHA_ID
    assert create_res.json()["name"] == "Indústria Alpha Sintética"
    assert create_res.json()["status"] == "active"

    list_res = client.get("/api/clients", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()["items"]) == 1
    assert list_res.json()["items"][0]["id"] == CLIENT_ALPHA_ID

    get_res = client.get(f"/api/clients/{CLIENT_ALPHA_ID}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Indústria Alpha Sintética"

    patch_res = client.patch(
        f"/api/clients/{CLIENT_ALPHA_ID}",
        json={"name": "Indústria Alpha Revisada", "status": "inactive"},
        headers=headers,
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Indústria Alpha Revisada"
    assert patch_res.json()["status"] == "inactive"

    # Garante que nenhuma RPC usou service_role e todas usaram o token do consultor
    for _fn, rpc_headers, _payload in calls:
        assert rpc_headers["apikey"] == "synthetic-anon-key"
        assert rpc_headers["Authorization"] == "Bearer synthetic-consultant-token"


def test_clients_cross_consultant_access_is_denied_even_with_inclusion_permission(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(
        monkeypatch,
        is_consultant=True,
        can_invite_consultants=True,
        rpc_handlers={
            "list_authorized_clients": lambda _p, _h: httpx.Response(
                200,
                json=[
                    {
                        "id": CLIENT_ALPHA_ID,
                        "name": "Indústria Alpha Sintética",
                        "status": "active",
                        "created_at": "2026-12-10T17:00:00+00:00",
                        "updated_at": "2026-12-10T17:00:00+00:00",
                    }
                ],
            ),
            "get_authorized_client": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Client access denied"}
            ),
            "update_authorized_client": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Client access denied"}
            ),
        },
    )
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    get_other = client.get(f"/api/clients/{CLIENT_BETA_ID}", headers=headers)
    assert get_other.status_code == 403
    assert get_other.json()["detail"] == "client_access_denied"

    patch_other = client.patch(
        f"/api/clients/{CLIENT_BETA_ID}",
        json={"name": "Tentativa Indevida"},
        headers=headers,
    )
    assert patch_other.status_code == 403
    assert patch_other.json()["detail"] == "client_access_denied"


def test_clients_validation_rejects_blank_name_invalid_status_and_empty_patch(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(monkeypatch)
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    assert client.post("/api/clients", json={"name": "   "}, headers=headers).status_code == 422
    assert (
        client.post(
            "/api/clients", json={"name": "Ok", "unexpected_field": True}, headers=headers
        ).status_code
        == 422
    )
    assert (
        client.patch(f"/api/clients/{CLIENT_ALPHA_ID}", json={}, headers=headers).status_code == 422
    )
    assert (
        client.patch(
            f"/api/clients/{CLIENT_ALPHA_ID}", json={"status": "archived"}, headers=headers
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/clients/{CLIENT_ALPHA_ID}", json={"name": "   "}, headers=headers
        ).status_code
        == 422
    )
