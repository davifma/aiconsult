from uuid import UUID

import httpx
from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_session_endpoint_rejects_missing_bearer_token() -> None:
    response = client.get("/api/session")

    assert response.status_code == 401


def test_initial_consultant_endpoint_rejects_missing_bearer_token() -> None:
    response = client.post(
        "/api/consultant/initial",
        json={"bootstrap_code": "synthetic-bootstrap-code"},
    )

    assert response.status_code == 401


def test_setup_status_requires_supabase_configuration() -> None:
    response = client.get("/api/consultant/setup-status")

    assert response.status_code == 503


def _http_response(
    method: str,
    url: str,
    status_code: int,
    payload: object,
) -> httpx.Response:
    return httpx.Response(
        status_code,
        json=payload,
        request=httpx.Request(method, url),
    )


def test_setup_status_returns_only_availability(
    monkeypatch,
) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://supabase.local")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.setattr(
        "app.main.httpx.post",
        lambda url, **kwargs: _http_response("POST", url, 200, True),
    )

    response = client.get("/api/consultant/setup-status")

    assert response.status_code == 200
    assert response.json() == {"available": True}


def test_session_uses_a_verified_access_token_and_returns_own_status(
    monkeypatch,
) -> None:
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://supabase.local")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.setattr(
        "app.main.httpx.get",
        lambda url, **kwargs: _http_response(
            "GET",
            url,
            200,
            {"id": "00000000-0000-4000-8000-000000000101"},
        ),
    )
    monkeypatch.setattr(
        "app.main.httpx.post",
        lambda url, **kwargs: _http_response(
            "POST",
            url,
            200,
            {
                "identity": {"email": "consultor@example.invalid"},
                "is_consultant": True,
                "can_invite_consultants": True,
                "setup_available": False,
            },
        ),
    )

    response = client.get(
        "/api/session",
        headers={"Authorization": "Bearer synthetic-access-token"},
    )

    assert response.status_code == 200
    assert response.json()["is_consultant"] is True
    assert response.json()["can_invite_consultants"] is True


def test_initial_consultant_rejects_an_invalid_setup_code(
    monkeypatch,
) -> None:
    monkeypatch.setenv("VSM_INITIAL_CONSULTANT_CODE", "expected-local-code")

    response = client.post(
        "/api/consultant/initial",
        headers={"Authorization": "Bearer synthetic-access-token"},
        json={"bootstrap_code": "incorrect-local-code"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "invalid_bootstrap_code"


def test_initial_consultant_uses_service_role_only_for_bootstrap(
    monkeypatch,
) -> None:
    subject = "00000000-0000-4000-8000-000000000101"
    monkeypatch.setenv("VSM_SUPABASE_URL", "http://supabase.local")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-key")
    monkeypatch.setenv("VSM_SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role")
    monkeypatch.setenv("VSM_INITIAL_CONSULTANT_CODE", "expected-local-code")
    monkeypatch.setattr(
        "app.main.httpx.get",
        lambda url, **kwargs: _http_response("GET", url, 200, {"id": subject}),
    )
    calls: list[tuple[str, dict[str, object]]] = []

    def fake_post(url: str, **kwargs) -> httpx.Response:
        calls.append((url, kwargs))
        return _http_response("POST", url, 200, {"identity_id": subject})

    monkeypatch.setattr("app.main.httpx.post", fake_post)

    response = client.post(
        "/api/consultant/initial",
        headers={"Authorization": "Bearer synthetic-access-token"},
        json={"bootstrap_code": "expected-local-code"},
    )

    assert response.status_code == 201
    assert response.json() == {"status": "consultant_created"}
    assert calls[0][1]["headers"]["Authorization"] == "Bearer synthetic-service-role"
    assert calls[0][1]["json"] == {"p_auth_subject": str(UUID(subject))}
