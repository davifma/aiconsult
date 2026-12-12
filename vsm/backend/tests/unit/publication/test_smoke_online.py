"""Testes RED/GREEN dos smoke tests pós-publicação (T148)."""

import importlib.util
import pathlib

import httpx

VSM_ROOT = pathlib.Path(__file__).resolve().parents[4]
SMOKE_PATH = VSM_ROOT / "scripts" / "publication" / "smoke_online.py"


def _load_smoke():
    assert SMOKE_PATH.is_file(), f"Missing smoke test script: {SMOKE_PATH}"
    spec = importlib.util.spec_from_file_location("vsm_smoke_online", SMOKE_PATH)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_smoke_online_passes_when_frontend_backend_auth_and_cors_match_contract() -> None:
    smoke = _load_smoke()
    expected_sha = "abc1234"

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url == "https://vsm.pages.dev/":
            return httpx.Response(200, text="<!doctype html><title>VSM</title>")
        if url == "https://api.vsm.example/health":
            return httpx.Response(
                200,
                json={
                    "status": "ok",
                    "version": expected_sha,
                    "environment": "online-restricted",
                },
                headers={
                    "x-content-type-options": "nosniff",
                    "referrer-policy": "no-referrer",
                },
            )
        if url == "https://api.vsm.example/api/consultant/setup-status":
            return httpx.Response(200, json={"available": False})
        if url in (
            "https://api.vsm.example/api/session",
            "https://api.vsm.example/api/clients",
        ) and request.method == "GET":
            return httpx.Response(401, json={"detail": "authentication_required"})
        if url == "https://api.vsm.example/api/session" and request.method == "OPTIONS":
            origin = request.headers.get("origin")
            if origin == "https://vsm.pages.dev":
                return httpx.Response(
                    200,
                    headers={"access-control-allow-origin": "https://vsm.pages.dev"},
                )
            return httpx.Response(400)
        raise AssertionError(f"Unexpected smoke request: {request.method} {url}")

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        report = smoke.run_smoke_checks(
            frontend_url="https://vsm.pages.dev",
            backend_url="https://api.vsm.example",
            expected_version=expected_sha,
            http_client=client,
        )

    assert report["passed"] is True, report["failures"]
    assert report["failures"] == []


def test_smoke_online_fails_on_wrong_version_unprotected_api_or_permissive_cors() -> None:
    smoke = _load_smoke()

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url == "https://vsm.pages.dev/":
            return httpx.Response(200, text="<html>ok</html>")
        if url == "https://api.vsm.example/health":
            return httpx.Response(
                200,
                json={"status": "ok", "version": "stale-sha", "environment": "development"},
            )
        if url == "https://api.vsm.example/api/consultant/setup-status":
            return httpx.Response(200, json={"available": False})
        if url == "https://api.vsm.example/api/session" and request.method == "GET":
            return httpx.Response(200, json={"leaked": True})
        if url == "https://api.vsm.example/api/clients" and request.method == "GET":
            return httpx.Response(401, json={"detail": "authentication_required"})
        if url == "https://api.vsm.example/api/session" and request.method == "OPTIONS":
            return httpx.Response(
                200,
                headers={"access-control-allow-origin": "*"},
            )
        return httpx.Response(500)

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        report = smoke.run_smoke_checks(
            frontend_url="https://vsm.pages.dev",
            backend_url="https://api.vsm.example",
            expected_version="new-sha-999",
            http_client=client,
        )

    assert report["passed"] is False
    failed_checks = {item["check"] for item in report["failures"]}
    assert "backend_health_version" in failed_checks
    assert "api_session_requires_auth" in failed_checks
    assert "cors_rejects_unauthorized_origin" in failed_checks


def test_smoke_online_rejects_non_200_frontend_even_with_html_doctype() -> None:
    """Codex P2-3: página de erro 503 com <!doctype html> deve falhar frontend_reachable."""
    smoke = _load_smoke()

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url == "https://vsm.pages.dev/":
            return httpx.Response(503, text="<!doctype html><html><body>Maintenance</body></html>")
        if url == "https://api.vsm.example/health":
            return httpx.Response(
                200,
                json={"status": "ok", "version": "abc1234", "environment": "online-restricted"},
                headers={"x-content-type-options": "nosniff", "referrer-policy": "no-referrer"},
            )
        if url == "https://api.vsm.example/api/consultant/setup-status":
            return httpx.Response(200, json={"available": False})
        if request.method == "GET":
            return httpx.Response(401)
        if request.headers.get("origin") == "https://vsm.pages.dev":
            return httpx.Response(200, headers={"access-control-allow-origin": "https://vsm.pages.dev"})
        return httpx.Response(400)

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        report = smoke.run_smoke_checks(
            frontend_url="https://vsm.pages.dev",
            backend_url="https://api.vsm.example",
            expected_version="abc1234",
            http_client=client,
        )

    assert report["passed"] is False
    assert "frontend_reachable" in {item["check"] for item in report["failures"]}
