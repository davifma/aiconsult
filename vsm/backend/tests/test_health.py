import pytest
from fastapi.testclient import TestClient

from app.main import app


def test_health_returns_default_version_and_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("VSM_APP_VERSION", raising=False)
    monkeypatch.delenv("NF_GIT_SHA", raising=False)
    monkeypatch.delenv("VSM_ENV", raising=False)

    client = TestClient(app)
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "version": "dev",
        "environment": "development",
    }


def test_health_returns_configured_version_and_environment_without_leaking_secrets(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("VSM_APP_VERSION", "  2026.12.11-abc1234  ")
    monkeypatch.setenv("VSM_ENV", "  online-restricted  ")
    monkeypatch.setenv("VSM_SUPABASE_ANON_KEY", "synthetic-anon-secret")
    monkeypatch.setenv("VSM_SUPABASE_SERVICE_ROLE_KEY", "synthetic-service-role-secret")
    monkeypatch.setenv("VSM_INITIAL_CONSULTANT_CODE", "synthetic-bootstrap-secret")

    client = TestClient(app)
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload == {
        "status": "ok",
        "version": "2026.12.11-abc1234",
        "environment": "online-restricted",
    }
    raw = response.text
    assert "synthetic-anon-secret" not in raw
    assert "synthetic-service-role-secret" not in raw
    assert "synthetic-bootstrap-secret" not in raw


def test_health_uses_nf_git_sha_when_vsm_app_version_unset(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Codex P2-5: propaga automaticamente NF_GIT_SHA do Northflank quando VSM_APP_VERSION não está fixada."""
    monkeypatch.delenv("VSM_APP_VERSION", raising=False)
    monkeypatch.setenv("NF_GIT_SHA", "f1eb701f6c6b6dccc5ea2ebf53a42654786ae0c7")
    monkeypatch.setenv("VSM_ENV", "online-restricted")

    client = TestClient(app)
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "version": "f1eb701f6c6b6dccc5ea2ebf53a42654786ae0c7",
        "environment": "online-restricted",
    }
