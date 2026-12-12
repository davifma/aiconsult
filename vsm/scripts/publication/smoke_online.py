#!/usr/bin/env python3
"""Smoke tests reais pós-publicação sem criação de usuários ou dados residuais (T148)."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any

import httpx

_UNAUTHORIZED_CORS_ORIGIN = "https://unauthorized-origin-check.vsm.invalid"


def run_smoke_checks(
    *,
    frontend_url: str,
    backend_url: str,
    expected_version: str | None = None,
    http_client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Executa verificações somente leitura contra frontend e backend publicados."""
    frontend_origin = frontend_url.rstrip("/")
    backend_base = backend_url.rstrip("/")
    failures: list[dict[str, str]] = []
    checks: list[dict[str, Any]] = []

    owns_client = http_client is None
    client = http_client or httpx.Client(timeout=10.0, follow_redirects=True)

    def record(name: str, ok: bool, detail: str) -> None:
        checks.append({"check": name, "ok": ok, "detail": detail})
        if not ok:
            failures.append({"check": name, "detail": detail})

    try:
        # 1. GET <frontend>/ -> HTTP 200
        fe_resp = client.get(f"{frontend_origin}/")
        fe_body_lower = fe_resp.text.lower()
        record(
            "frontend_reachable",
            fe_resp.status_code == 200
            and ("<html" in fe_body_lower or "<!doctype html" in fe_body_lower),
            f"status={fe_resp.status_code}",
        )

        # 2. GET <backend>/health -> HTTP 200 + status=ok + versão + headers defensivos
        health_resp = client.get(f"{backend_base}/health")
        health_payload: dict[str, Any] = {}
        try:
            health_payload = health_resp.json()
        except ValueError:
            health_payload = {}

        record(
            "backend_health_status",
            health_resp.status_code == 200 and health_payload.get("status") == "ok",
            f"status={health_resp.status_code} body={health_payload}",
        )
        if expected_version:
            actual_version = str(health_payload.get("version", ""))
            record(
                "backend_health_version",
                actual_version == expected_version or actual_version.startswith(expected_version[:7]),
                f"expected={expected_version} actual={actual_version}",
            )
        record(
            "backend_health_environment_non_dev",
            str(health_payload.get("environment", "")).lower() != "development",
            f"environment={health_payload.get('environment')}",
        )
        record(
            "backend_defensive_headers",
            health_resp.headers.get("x-content-type-options", "").lower() == "nosniff"
            and health_resp.headers.get("referrer-policy", "").lower() == "no-referrer",
            f"x-content-type-options={health_resp.headers.get('x-content-type-options')} referrer-policy={health_resp.headers.get('referrer-policy')}",
        )

        # 3. GET <backend>/api/consultant/setup-status -> HTTP 200 com campo booleano available
        setup_resp = client.get(f"{backend_base}/api/consultant/setup-status")
        setup_payload: dict[str, Any] = {}
        try:
            setup_payload = setup_resp.json()
        except ValueError:
            setup_payload = {}
        record(
            "setup_status_reachable",
            setup_resp.status_code == 200 and isinstance(setup_payload.get("available"), bool),
            f"status={setup_resp.status_code} available={setup_payload.get('available')}",
        )

        # 4. Rotas protegidas sem Bearer devem retornar 401
        session_resp = client.get(f"{backend_base}/api/session")
        record(
            "api_session_requires_auth",
            session_resp.status_code == 401,
            f"status={session_resp.status_code}",
        )

        clients_resp = client.get(f"{backend_base}/api/clients")
        record(
            "api_clients_requires_auth",
            clients_resp.status_code == 401,
            f"status={clients_resp.status_code}",
        )

        # 5. CORS preflight aceita origem do frontend e rejeita origem não autorizada
        cors_ok_resp = client.options(
            f"{backend_base}/api/session",
            headers={
                "Origin": frontend_origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "Authorization",
            },
        )
        record(
            "cors_allows_frontend_origin",
            cors_ok_resp.headers.get("access-control-allow-origin") == frontend_origin,
            f"acao={cors_ok_resp.headers.get('access-control-allow-origin')}",
        )

        cors_bad_resp = client.options(
            f"{backend_base}/api/session",
            headers={
                "Origin": _UNAUTHORIZED_CORS_ORIGIN,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "Authorization",
            },
        )
        bad_acao = cors_bad_resp.headers.get("access-control-allow-origin")
        record(
            "cors_rejects_unauthorized_origin",
            bad_acao is None and bad_acao != "*",
            f"acao={bad_acao}",
        )
    finally:
        if owns_client:
            client.close()

    return {
        "passed": len(failures) == 0,
        "checks": checks,
        "failures": failures,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Executa smoke tests somente leitura pós-publicação (T148)."
    )
    parser.add_argument("--frontend-url", required=True)
    parser.add_argument("--backend-url", required=True)
    parser.add_argument("--expected-version", default=None)
    args = parser.parse_args()

    report = run_smoke_checks(
        frontend_url=args.frontend_url,
        backend_url=args.backend_url,
        expected_version=args.expected_version,
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
