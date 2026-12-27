"""Testes de integração para paginação retrocompatível (T154 parcela paginação / T155 — A1, OpenAPI 0.2.6)."""

from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.main import app


CLIENT_IDS = [
    f"00000000-0000-4000-8000-00000000d00{i}" for i in range(1, 6)
]
JOURNEY_IDS = [
    f"00000000-0000-4000-8000-00000000e00{i}" for i in range(1, 6)
]
INVITATION_IDS = [
    f"00000000-0000-4000-8000-00000000f00{i}" for i in range(1, 6)
]


def _make_client_rows(count: int = 5) -> list[dict[str, Any]]:
    return [
        {
            "id": CLIENT_IDS[i],
            "name": f"Cliente {i + 1}",
            "status": "active",
            "created_at": f"2026-12-14T10:0{i}:00+00:00",
            "updated_at": f"2026-12-14T10:0{i}:00+00:00",
        }
        for i in range(count)
    ]


def _make_journey_rows(count: int = 5) -> list[dict[str, Any]]:
    return [
        {
            "id": JOURNEY_IDS[i],
            "client_id": CLIENT_IDS[0],
            "client_name": "Cliente 1",
            "name": f"Jornada {i + 1}",
            "description": f"Descrição {i + 1}",
            "status": "active",
            "created_at": f"2026-12-14T11:0{i}:00+00:00",
            "updated_at": f"2026-12-14T11:0{i}:00+00:00",
        }
        for i in range(count)
    ]


def _make_invitation_rows(count: int = 5) -> list[dict[str, Any]]:
    return [
        {
            "id": INVITATION_IDS[i],
            "invited_email": f"convidado{i + 1}@example.invalid",
            "status": "pending",
            "expires_at": "2026-12-20T12:00:00+00:00",
            "created_at": f"2026-12-14T12:0{i}:00+00:00",
            "accepted_at": None,
            "revoked_at": None,
        }
        for i in range(count)
    ]


@pytest.fixture()
def auth_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "https://supabase.example.invalid")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "anon-key-test")
    monkeypatch.setattr(
        "app.main._auth_user",
        lambda token, url, anon_key: {"id": "00000000-0000-4000-8000-00000000c101"},
    )


def _mock_rpc(
    monkeypatch: pytest.MonkeyPatch,
    *,
    is_consultant: bool = True,
    can_invite_consultants: bool = True,
    clients: list[dict[str, Any]] | None = None,
    journeys: list[dict[str, Any]] | None = None,
    invitations: list[dict[str, Any]] | None = None,
) -> None:
    session_payload = {
        "identity": {"id": "00000000-0000-4000-8000-00000000c001"},
        "is_consultant": is_consultant,
        "can_invite_consultants": can_invite_consultants,
    }

    def fake_client_rpc(function_name: str, payload: dict[str, Any], **kwargs: Any) -> Any:
        if function_name == "current_consultant_status":
            return session_payload
        if function_name == "list_authorized_clients":
            return clients if clients is not None else _make_client_rows()
        raise AssertionError(f"Unexpected client RPC: {function_name}")

    def fake_journey_rpc(function_name: str, payload: dict[str, Any], **kwargs: Any) -> Any:
        if function_name == "current_consultant_status":
            return session_payload
        if function_name == "list_authorized_journeys":
            rows = journeys if journeys is not None else _make_journey_rows()
            if "p_client_id" in payload:
                return [r for r in rows if r["client_id"] == payload["p_client_id"]]
            return rows
        raise AssertionError(f"Unexpected journey RPC: {function_name}")

    def fake_invitation_rpc(function_name: str, payload: dict[str, Any], **kwargs: Any) -> Any:
        if function_name == "current_consultant_status":
            return session_payload
        if function_name == "list_platform_invitations":
            return invitations if invitations is not None else _make_invitation_rows()
        raise AssertionError(f"Unexpected invitation RPC: {function_name}")

    monkeypatch.setattr("app.services.client_service._post_user_rpc", fake_client_rpc)
    monkeypatch.setattr("app.services.journey_service._post_user_rpc", fake_journey_rpc)
    monkeypatch.setattr("app.services.platform_invitation_service._post_rpc", fake_invitation_rpc)


@pytest.mark.parametrize(
    "endpoint",
    ["/api/clients", "/api/journeys", "/api/invitations/platform"],
)
def test_list_without_pagination_params_preserves_legacy_response(
    auth_env: None, monkeypatch: pytest.MonkeyPatch, endpoint: str
) -> None:
    _mock_rpc(monkeypatch)
    client = TestClient(app)

    response = client.get(endpoint, headers={"Authorization": "Bearer valid-token"})
    assert response.status_code == 200
    body = response.json()
    assert set(body.keys()) == {"items"}
    assert len(body["items"]) == 5
    if endpoint == "/api/invitations/platform":
        assert "accepted_at" in body["items"][0]
        assert body["items"][0]["accepted_at"] is None
        assert "revoked_at" in body["items"][0]
        assert body["items"][0]["revoked_at"] is None


@pytest.mark.parametrize(
    "endpoint",
    ["/api/clients", "/api/journeys", "/api/invitations/platform"],
)
def test_list_with_pagination_params_returns_page_slice_and_metadata(
    auth_env: None, monkeypatch: pytest.MonkeyPatch, endpoint: str
) -> None:
    _mock_rpc(monkeypatch)
    client = TestClient(app)

    resp1 = client.get(
        f"{endpoint}?page=1&page_size=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp1.status_code == 200
    body1 = resp1.json()
    assert len(body1["items"]) == 2
    assert body1["page"] == 1
    assert body1["page_size"] == 2
    assert body1["total"] == 5
    assert body1["has_more"] is True
    if endpoint == "/api/invitations/platform":
        assert "accepted_at" in body1["items"][0]
        assert body1["items"][0]["accepted_at"] is None
        assert "revoked_at" in body1["items"][0]
        assert body1["items"][0]["revoked_at"] is None

    resp2 = client.get(
        f"{endpoint}?page=2&page_size=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp2.status_code == 200
    body2 = resp2.json()
    assert [item["id"] for item in body1["items"]] != [
        item["id"] for item in body2["items"]
    ]
    assert len(body2["items"]) == 2
    assert body2["page"] == 2
    assert body2["has_more"] is True

    resp3 = client.get(
        f"{endpoint}?page=3&page_size=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp3.status_code == 200
    body3 = resp3.json()
    assert len(body3["items"]) == 1
    assert body3["page"] == 3
    assert body3["page_size"] == 2
    assert body3["total"] == 5
    assert body3["has_more"] is False

    resp_empty = client.get(
        f"{endpoint}?page=4&page_size=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp_empty.status_code == 200
    body_empty = resp_empty.json()
    assert body_empty["items"] == []
    assert body_empty["page"] == 4
    assert body_empty["page_size"] == 2
    assert body_empty["total"] == 5
    assert body_empty["has_more"] is False


@pytest.mark.parametrize(
    "endpoint",
    ["/api/clients", "/api/journeys", "/api/invitations/platform"],
)
@pytest.mark.parametrize(
    "query",
    ["page=0", "page_size=0", "page_size=101"],
)
def test_list_pagination_rejects_invalid_bounds(
    auth_env: None, monkeypatch: pytest.MonkeyPatch, endpoint: str, query: str
) -> None:
    _mock_rpc(monkeypatch)
    client = TestClient(app)

    response = client.get(
        f"{endpoint}?{query}",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert response.status_code == 422


def test_list_pagination_enforces_authorization_before_paging(
    auth_env: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    _mock_rpc(monkeypatch, is_consultant=False, can_invite_consultants=False)
    client = TestClient(app)

    for endpoint in ("/api/clients", "/api/journeys", "/api/invitations/platform"):
        response = client.get(
            f"{endpoint}?page=1&page_size=2",
            headers={"Authorization": "Bearer valid-token"},
        )
        assert response.status_code == 403


def test_list_pagination_isolated_page_or_page_size_defaults(
    auth_env: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    _mock_rpc(monkeypatch)
    client = TestClient(app)

    resp_page_only = client.get(
        "/api/clients?page=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp_page_only.status_code == 200
    body_page = resp_page_only.json()
    assert body_page["page"] == 2
    assert body_page["page_size"] == 20
    assert body_page["total"] == 5
    assert body_page["has_more"] is False
    assert body_page["items"] == []

    resp_size_only = client.get(
        "/api/clients?page_size=2",
        headers={"Authorization": "Bearer valid-token"},
    )
    assert resp_size_only.status_code == 200
    body_size = resp_size_only.json()
    assert body_size["page"] == 1
    assert body_size["page_size"] == 2
    assert body_size["total"] == 5
    assert body_size["has_more"] is True
    assert [item["id"] for item in body_size["items"]] == CLIENT_IDS[:2]
