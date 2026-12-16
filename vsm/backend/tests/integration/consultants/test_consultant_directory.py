from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app

OPERATOR_SUB = "00000000-0000-4000-8000-00000000e101"
OPERATOR_ID = "00000000-0000-4000-8000-00000000e201"
OTHER_CONSULTANT_ID = "00000000-0000-4000-8000-00000000e202"
OLD_INVITE_ID = "00000000-0000-4000-8000-00000000e301"
NEW_CONSULTANT_ID = "00000000-0000-4000-8000-00000000e203"


def _configure_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://127.0.0.1:54321")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.setenv("VSM_SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role-secret")


def _status_payload(
    *,
    is_consultant: bool = True,
    can_invite_consultants: bool = True,
) -> dict[str, Any]:
    return {
        "identity": {
            "id": OPERATOR_ID,
            "email": "operador@vsm.invalid",
            "display_name": "Operador Sintético",
            "locale": "pt-BR",
        },
        "is_consultant": is_consultant,
        "can_invite_consultants": can_invite_consultants,
        "setup_available": False,
    }


def test_consultants_directory_requires_authentication(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    client = TestClient(app)

    assert client.get("/api/consultants").status_code == 401
    assert client.get(f"/api/consultants/consultant:{OTHER_CONSULTANT_ID}").status_code == 401


def test_list_consultants_denies_non_consultant(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": OPERATOR_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(
                200,
                json=_status_payload(is_consultant=False, can_invite_consultants=False),
            )
        raise AssertionError(f"Unexpected RPC call for non-consultant: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    resp = client.get(
        "/api/consultants",
        headers={"Authorization": "Bearer user-access-token"},
    )
    assert resp.status_code == 403
    assert resp.json()["detail"] == "consultant_profile_required"


def test_list_consultants_basic_consultant_uses_user_bearer_and_returns_contract(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    captured_rpc_calls: list[tuple[str, dict[str, Any], dict[str, str]]] = []

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": OPERATOR_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(
                200,
                json=_status_payload(is_consultant=True, can_invite_consultants=False),
            )
        if url.endswith("/rpc/list_authorized_consultant_directory"):
            captured_rpc_calls.append(
                (url, dict(kwargs.get("json") or {}), dict(kwargs.get("headers") or {}))
            )
            return httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "entry_key": f"consultant:{OTHER_CONSULTANT_ID}",
                            "entry_kind": "consultant",
                            "identity_id": OTHER_CONSULTANT_ID,
                            "display_name": "Consultor B Sintético",
                            "email": None,
                            "current_status": "consultant_active",
                            "latest_invitation_id": None,
                            "latest_invitation_expires_at": None,
                            "authorized_invitation_count": None,
                            "can_invite_consultants": None,
                            "can_deactivate_consultants": None,
                        }
                    ],
                    "page": 1,
                    "page_size": 20,
                    "total": 1,
                    "has_more": False,
                    "status_counts": {
                        "consultant_active": 1,
                        "consultant_deactivated": 0,
                        "invite_pending": 0,
                        "invite_revoked": 0,
                        "invite_expired": 0,
                    },
                },
            )
        raise AssertionError(f"Unexpected RPC call: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    resp = client.get(
        "/api/consultants",
        headers={"Authorization": "Bearer user-access-token"},
    )
    assert resp.status_code == 200
    assert len(captured_rpc_calls) == 1
    _, rpc_json, rpc_headers = captured_rpc_calls[0]
    assert rpc_headers.get("Authorization") == "Bearer user-access-token"
    assert "p_operator_identity_id" not in rpc_json

    body = resp.json()
    assert body["total"] == 1
    assert body["has_more"] is False
    assert body["status_counts"]["invite_pending"] == 0
    assert body["items"][0]["email"] is None


def test_list_consultants_forwards_filter_and_pagination_params(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)
    captured_params: dict[str, Any] = {}

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": OPERATOR_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(200, json=_status_payload())
        if url.endswith("/rpc/list_authorized_consultant_directory"):
            captured_params.update(kwargs.get("json") or {})
            return httpx.Response(
                200,
                json={
                    "items": [],
                    "page": 2,
                    "page_size": 10,
                    "total": 10,
                    "has_more": False,
                    "status_counts": {
                        "consultant_active": 3,
                        "consultant_deactivated": 0,
                        "invite_pending": 7,
                        "invite_revoked": 0,
                        "invite_expired": 0,
                    },
                },
            )
        raise AssertionError(f"Unexpected RPC call: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    resp = client.get(
        "/api/consultants?status=invite_pending&page=2&page_size=10",
        headers={"Authorization": "Bearer user-access-token"},
    )
    assert resp.status_code == 200
    assert captured_params == {
        "p_status": "invite_pending",
        "p_page": 2,
        "p_page_size": 10,
    }


def test_get_consultant_detail_rejects_invalid_entry_key(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": OPERATOR_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(200, json=_status_payload())
        raise AssertionError(f"Unexpected RPC call for invalid entryKey: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    resp = client.get(
        "/api/consultants/invalid-key-format",
        headers={"Authorization": "Bearer user-access-token"},
    )
    assert resp.status_code == 422


def test_get_consultant_detail_resolves_old_invite_key_without_tokens(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _configure_env(monkeypatch)

    def fake_get(url: str, **kwargs: Any) -> httpx.Response:
        return httpx.Response(200, json={"id": OPERATOR_SUB})

    def fake_post(url: str, **kwargs: Any) -> httpx.Response:
        if url.endswith("/rpc/current_consultant_status"):
            return httpx.Response(200, json=_status_payload())
        if url.endswith("/rpc/get_authorized_consultant_directory_detail"):
            assert kwargs.get("json") == {"p_entry_key": f"invite:{OLD_INVITE_ID}"}
            return httpx.Response(
                200,
                json={
                    "summary": {
                        "entry_key": f"consultant:{NEW_CONSULTANT_ID}",
                        "entry_kind": "consultant",
                        "identity_id": NEW_CONSULTANT_ID,
                        "display_name": "Novo Consultor Sintético",
                        "email": "novo@vsm.invalid",
                        "current_status": "consultant_active",
                        "latest_invitation_id": OLD_INVITE_ID,
                        "latest_invitation_expires_at": "2026-12-20T12:00:00+00:00",
                        "authorized_invitation_count": 1,
                        "can_invite_consultants": False,
                        "can_deactivate_consultants": False,
                    },
                    "invitation_history": [
                        {
                            "id": OLD_INVITE_ID,
                            "invited_email": "novo@vsm.invalid",
                            "status": "accepted",
                            "expires_at": "2026-12-20T12:00:00+00:00",
                            "created_at": "2026-12-14T10:00:00+00:00",
                            "accepted_at": "2026-12-14T11:00:00+00:00",
                            "revoked_at": None,
                        }
                    ],
                    "lifecycle_history": None,
                    "permission_history": None,
                },
            )
        raise AssertionError(f"Unexpected RPC call: {url}")

    monkeypatch.setattr(httpx, "get", fake_get)
    monkeypatch.setattr(httpx, "post", fake_post)

    client = TestClient(app)
    resp = client.get(
        f"/api/consultants/invite:{OLD_INVITE_ID}",
        headers={"Authorization": "Bearer user-access-token"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["summary"]["entry_key"] == f"consultant:{NEW_CONSULTANT_ID}"
    assert len(body["invitation_history"]) == 1
    assert "invitation_token" not in body["invitation_history"][0]
    assert "token_hash" not in body["invitation_history"][0]
