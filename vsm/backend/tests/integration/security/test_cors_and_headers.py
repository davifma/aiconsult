"""Testes RED/GREEN de CORS restritivo e headers defensivos (T111 — Parcela A)."""

import pytest
from fastapi.testclient import TestClient

from app.core.security import parse_allowed_origins
from app.main import create_app


def test_parse_allowed_origins_rejects_wildcard_and_invalid_entries() -> None:
    origins = parse_allowed_origins(
        "https://vsm.pages.dev, *, http://malicious.invalid/,  https://app.vsm.example/  , ftp://bad.example",
        environment="online-restricted",
    )
    assert origins == [
        "https://vsm.pages.dev",
        "http://malicious.invalid",
        "https://app.vsm.example",
    ]
    assert "*" not in origins


def test_parse_allowed_origins_fails_closed_in_online_env_when_unset() -> None:
    assert parse_allowed_origins("", environment="online-restricted") == []
    assert parse_allowed_origins("", environment="production") == []
    dev_origins = parse_allowed_origins("", environment="development")
    assert "http://127.0.0.1:5173" in dev_origins
    assert "*" not in dev_origins


def test_cors_allows_configured_origin_and_blocks_unauthorized_origin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("VSM_ENV", "online-restricted")
    monkeypatch.setenv("VSM_CORS_ALLOWED_ORIGINS", "https://vsm.pages.dev")
    client = TestClient(create_app())

    allowed_preflight = client.options(
        "/api/session",
        headers={
            "Origin": "https://vsm.pages.dev",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization, Content-Type",
        },
    )
    assert allowed_preflight.status_code == 200
    assert allowed_preflight.headers.get("access-control-allow-origin") == "https://vsm.pages.dev"
    allow_methods = allowed_preflight.headers.get("access-control-allow-methods", "")
    for method in ("GET", "POST", "PATCH", "OPTIONS"):
        assert method in allow_methods
    assert "DELETE" not in allow_methods

    blocked_preflight = client.options(
        "/api/session",
        headers={
            "Origin": "https://evil.invalid",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization",
        },
    )
    assert blocked_preflight.headers.get("access-control-allow-origin") is None


def test_defensive_security_headers_applied_on_health_and_api_responses(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("VSM_ENV", "online-restricted")
    monkeypatch.setenv("VSM_CORS_ALLOWED_ORIGINS", "https://vsm.pages.dev")
    client = TestClient(create_app())

    health_resp = client.get("/health")
    assert health_resp.status_code == 200
    assert health_resp.headers.get("x-content-type-options") == "nosniff"
    assert health_resp.headers.get("referrer-policy") == "no-referrer"
    assert health_resp.headers.get("x-frame-options") == "DENY"
    assert "max-age=" in health_resp.headers.get("strict-transport-security", "")

    api_resp = client.get("/api/session")
    assert api_resp.status_code == 401
    assert api_resp.headers.get("x-content-type-options") == "nosniff"
    assert api_resp.headers.get("referrer-policy") == "no-referrer"
    assert api_resp.headers.get("cache-control") == "no-store"


def test_hsts_not_forced_on_local_http_development(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("VSM_ENV", "development")
    monkeypatch.delenv("VSM_CORS_ALLOWED_ORIGINS", raising=False)
    client = TestClient(create_app())

    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("referrer-policy") == "no-referrer"
    assert resp.headers.get("strict-transport-security") is None
