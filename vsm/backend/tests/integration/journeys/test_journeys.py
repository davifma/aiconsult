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
JOURNEYS_RLS_SQL = REPO_VSM_ROOT / "supabase" / "tests" / "journeys_rls.sql"

CONSULTANT_A_SUB = "00000000-0000-4000-8000-00000000c111"
CONSULTANT_A_ID = "00000000-0000-4000-8000-00000000c011"
CONSULTANT_B_ID = "00000000-0000-4000-8000-00000000c012"
CLIENT_ALPHA_ID = "00000000-0000-4000-8000-00000000d101"
CLIENT_BETA_ID = "00000000-0000-4000-8000-00000000d102"
JOURNEY_ALPHA_1_ID = "00000000-0000-4000-8000-00000000e101"
JOURNEY_ALPHA_2_ID = "00000000-0000-4000-8000-00000000e102"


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


def test_journeys_rls_and_postgres_isolation() -> None:
    """T060 / T024 Parcela B: valida schema journey/participation, RLS, igualdade administrativa e isolamento real no PostgreSQL."""
    output = _run_sql_file(JOURNEYS_RLS_SQL)
    assert "Journey isolation, equal administration and RLS tests passed" in output


def test_authorization_and_admin_equality_for_journeys() -> None:
    """T030 Parcela B / T064: valida autorização de jornada, igualdade administrativa sem privilégio exclusivo do criador e bloqueio lateral."""
    from app.security.authorization import (
        AuthorizationContext,
        JourneyAction,
        authorize_journey_action,
    )
    from app.services.journey_admin_service import (
        evaluate_journey_admin_rights,
        require_equal_journey_administration,
    )

    creator_a = AuthorizationContext(
        identity_id=CONSULTANT_A_ID,
        is_active_consultant=True,
        can_invite_consultants=True,
        authorized_client_ids=frozenset({CLIENT_ALPHA_ID}),
        journey_memberships=frozenset(
            {
                (JOURNEY_ALPHA_1_ID, "consultoria"),
                (JOURNEY_ALPHA_2_ID, "consultoria"),
            }
        ),
    )
    co_consultant_b = AuthorizationContext(
        identity_id=CONSULTANT_B_ID,
        is_active_consultant=True,
        can_invite_consultants=False,
        authorized_client_ids=frozenset({CLIENT_BETA_ID}),
        journey_memberships=frozenset({(JOURNEY_ALPHA_1_ID, "consultoria")}),
    )
    creator_removed_from_j1 = AuthorizationContext(
        identity_id=CONSULTANT_A_ID,
        is_active_consultant=True,
        can_invite_consultants=True,
        authorized_client_ids=frozenset({CLIENT_ALPHA_ID}),
        journey_memberships=frozenset({(JOURNEY_ALPHA_2_ID, "consultoria")}),
    )
    operational_platform_consultant = AuthorizationContext(
        identity_id="00000000-0000-4000-8000-00000000c015",
        is_active_consultant=True,
        can_invite_consultants=True,
        authorized_client_ids=frozenset(),
        journey_memberships=frozenset({(JOURNEY_ALPHA_1_ID, "operacional")}),
    )

    # Criação requer cliente autorizado; inclusion_permission não concede acesso a outro cliente
    assert (
        authorize_journey_action(
            creator_a, JourneyAction.CREATE, client_id=CLIENT_ALPHA_ID
        ).allowed
        is True
    )
    cross_create = authorize_journey_action(
        creator_a, JourneyAction.CREATE, client_id=CLIENT_BETA_ID
    )
    assert cross_create.allowed is False
    assert cross_create.reason == "client_access_denied"

    # Igualdade administrativa: criador A e co-consultor B possuem os mesmos direitos em J1
    rights_a = evaluate_journey_admin_rights(
        creator_a, journey_id=JOURNEY_ALPHA_1_ID, creator_identity_id=CONSULTANT_A_ID
    )
    rights_b = evaluate_journey_admin_rights(
        co_consultant_b, journey_id=JOURNEY_ALPHA_1_ID, creator_identity_id=CONSULTANT_A_ID
    )
    assert rights_a == rights_b
    assert rights_b.can_read is True
    assert rights_b.can_update is True
    assert rights_b.has_exclusive_creator_privilege is False

    # Autoria da criação NÃO concede privilégio exclusivo quando criador não está associado à jornada
    removed_rights = evaluate_journey_admin_rights(
        creator_removed_from_j1,
        journey_id=JOURNEY_ALPHA_1_ID,
        creator_identity_id=CONSULTANT_A_ID,
    )
    assert removed_rights.can_read is False
    assert removed_rights.can_update is False

    # Associação administrativa em J1 NÃO concede acesso lateral a J2 (mesmo cliente) nem criação em Cliente Alpha
    lateral_j2 = authorize_journey_action(
        co_consultant_b, JourneyAction.ADMINISTER, journey_id=JOURNEY_ALPHA_2_ID
    )
    assert lateral_j2.allowed is False
    assert lateral_j2.reason == "journey_access_denied"

    lateral_client = authorize_journey_action(
        co_consultant_b, JourneyAction.CREATE, client_id=CLIENT_ALPHA_ID
    )
    assert lateral_client.allowed is False

    # Consultor na plataforma com perfil Operacional na jornada NÃO pode administrar a jornada
    with pytest.raises(Exception) as exc_info:
        require_equal_journey_administration(
            operational_platform_consultant,
            journey_id=JOURNEY_ALPHA_1_ID,
            creator_identity_id=CONSULTANT_A_ID,
        )
    assert getattr(exc_info.value, "status_code", None) == 403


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
                        "email": "consultant-a-journeys@example.invalid",
                        "display_name": "Consultor A Jornadas",
                        "locale": "pt-BR",
                    },
                    "is_consultant": is_consultant,
                    "can_invite_consultants": can_invite_consultants,
                    "setup_available": False,
                },
            )
        if fn_name in handlers:
            return handlers[fn_name](json, headers)
        raise AssertionError(f"Unexpected RPC call: {fn_name}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)
    return calls


def test_journeys_endpoints_require_authentication(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_supabase_env(monkeypatch)
    client = TestClient(app)

    assert client.get("/api/journeys").status_code == 401
    assert (
        client.post(
            "/api/journeys",
            json={"client_id": CLIENT_ALPHA_ID, "name": "Jornada Sem Auth"},
        ).status_code
        == 401
    )
    assert client.get(f"/api/journeys/{JOURNEY_ALPHA_1_ID}").status_code == 401
    assert (
        client.patch(
            f"/api/journeys/{JOURNEY_ALPHA_1_ID}", json={"name": "Atualizada"}
        ).status_code
        == 401
    )


def test_journeys_endpoints_reject_non_consultant_user(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(monkeypatch, is_consultant=False, can_invite_consultants=False)
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-user-token"}

    list_res = client.get("/api/journeys", headers=headers)
    assert list_res.status_code == 403
    assert list_res.json()["detail"] == "consultant_profile_required"

    create_res = client.post(
        "/api/journeys",
        json={"client_id": CLIENT_ALPHA_ID, "name": "Jornada Indevida"},
        headers=headers,
    )
    assert create_res.status_code == 403
    assert create_res.json()["detail"] == "consultant_profile_required"


def test_journeys_crud_multiple_per_client_without_governance_or_operational_uses_user_token(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _set_supabase_env(monkeypatch)
    journey_1 = {
        "id": JOURNEY_ALPHA_1_ID,
        "client_id": CLIENT_ALPHA_ID,
        "client_name": "Indústria Alpha Sintética",
        "name": "Jornada Comercial VSM",
        "description": "Mapeamento do fluxo comercial",
        "status": "active",
        "created_at": "2026-12-11T15:00:00+00:00",
        "updated_at": "2026-12-11T15:00:00+00:00",
    }
    journey_2 = {
        "id": JOURNEY_ALPHA_2_ID,
        "client_id": CLIENT_ALPHA_ID,
        "client_name": "Indústria Alpha Sintética",
        "name": "Jornada Operações VSM",
        "description": "",
        "status": "active",
        "created_at": "2026-12-11T15:05:00+00:00",
        "updated_at": "2026-12-11T15:05:00+00:00",
    }
    updated_journey_1 = {
        **journey_1,
        "name": "Jornada Comercial Revisada",
        "description": "Escopo atualizado sem privilégio exclusivo",
        "status": "inactive",
        "updated_at": "2026-12-11T15:10:00+00:00",
    }
    created_seq = [journey_1, journey_2]

    def handle_create(payload: dict[str, Any], _h: dict[str, str]) -> httpx.Response:
        assert payload["p_client_id"] == CLIENT_ALPHA_ID
        return httpx.Response(200, json=created_seq.pop(0))

    calls = _mock_auth_and_rpc(
        monkeypatch,
        rpc_handlers={
            "create_authorized_journey": handle_create,
            "list_authorized_journeys": lambda payload, _h: httpx.Response(
                200,
                json=[journey_2, journey_1],
            ),
            "get_authorized_journey": lambda payload, _h: (
                httpx.Response(200, json=journey_1)
                if payload["p_journey_id"] == JOURNEY_ALPHA_1_ID
                else httpx.Response(
                    403, json={"code": "42501", "message": "Journey access denied"}
                )
            ),
            "update_authorized_journey": lambda payload, _h: httpx.Response(
                200, json=updated_journey_1
            ),
        },
    )
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    # Cria duas jornadas para o mesmo cliente sem exigir participantes de Governança/Operacional
    res_1 = client.post(
        "/api/journeys",
        json={
            "client_id": CLIENT_ALPHA_ID,
            "name": "  Jornada Comercial VSM  ",
            "description": "  Mapeamento do fluxo comercial  ",
        },
        headers=headers,
    )
    assert res_1.status_code == 201
    assert res_1.json()["id"] == JOURNEY_ALPHA_1_ID
    assert res_1.json()["name"] == "Jornada Comercial VSM"
    assert res_1.json()["status"] == "active"

    res_2 = client.post(
        "/api/journeys",
        json={"client_id": CLIENT_ALPHA_ID, "name": "Jornada Operações VSM"},
        headers=headers,
    )
    assert res_2.status_code == 201
    assert res_2.json()["id"] == JOURNEY_ALPHA_2_ID

    list_res = client.get(f"/api/journeys?client_id={CLIENT_ALPHA_ID}", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()["items"]) == 2

    get_res = client.get(f"/api/journeys/{JOURNEY_ALPHA_1_ID}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["client_id"] == CLIENT_ALPHA_ID

    patch_res = client.patch(
        f"/api/journeys/{JOURNEY_ALPHA_1_ID}",
        json={
            "name": "Jornada Comercial Revisada",
            "description": "Escopo atualizado sem privilégio exclusivo",
            "status": "inactive",
        },
        headers=headers,
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Jornada Comercial Revisada"
    assert patch_res.json()["status"] == "inactive"

    # Garante menor privilégio: apenas chave anon + token do usuário (sem service_role)
    for _fn, rpc_headers, _payload in calls:
        assert rpc_headers["apikey"] == "synthetic-anon-key"
        assert rpc_headers["Authorization"] == "Bearer synthetic-consultant-token"


def test_journeys_cross_access_denied_even_with_inclusion_permission(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(
        monkeypatch,
        is_consultant=True,
        can_invite_consultants=True,
        rpc_handlers={
            "create_authorized_journey": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Client access denied"}
            ),
            "list_authorized_journeys": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Client access denied"}
            ),
            "get_authorized_journey": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Journey access denied"}
            ),
            "update_authorized_journey": lambda _p, _h: httpx.Response(
                403, json={"code": "42501", "message": "Journey access denied"}
            ),
        },
    )
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    assert (
        client.post(
            "/api/journeys",
            json={"client_id": CLIENT_BETA_ID, "name": "Jornada Indevida"},
            headers=headers,
        ).status_code
        == 403
    )
    assert client.get(f"/api/journeys?client_id={CLIENT_BETA_ID}", headers=headers).status_code == 403
    assert client.get(f"/api/journeys/{JOURNEY_ALPHA_2_ID}", headers=headers).status_code == 403
    assert (
        client.patch(
            f"/api/journeys/{JOURNEY_ALPHA_2_ID}",
            json={"name": "Tentativa Lateral"},
            headers=headers,
        ).status_code
        == 403
    )


def test_journeys_validation_rejects_invalid_payloads(monkeypatch: pytest.MonkeyPatch) -> None:
    _set_supabase_env(monkeypatch)
    _mock_auth_and_rpc(monkeypatch)
    client = TestClient(app)
    headers = {"Authorization": "Bearer synthetic-consultant-token"}

    assert (
        client.post(
            "/api/journeys",
            json={"client_id": CLIENT_ALPHA_ID, "name": "   "},
            headers=headers,
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/journeys",
            json={
                "client_id": CLIENT_ALPHA_ID,
                "name": "Jornada Extra",
                "unexpected_field": True,
            },
            headers=headers,
        ).status_code
        == 422
    )
    assert (
        client.patch(f"/api/journeys/{JOURNEY_ALPHA_1_ID}", json={}, headers=headers).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/journeys/{JOURNEY_ALPHA_1_ID}",
            json={"status": "archived"},
            headers=headers,
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/journeys/{JOURNEY_ALPHA_1_ID}",
            json={"name": "   "},
            headers=headers,
        ).status_code
        == 422
    )
