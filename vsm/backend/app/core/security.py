"""Configuração de CORS restritivo e headers defensivos do backend (T111 — Parcela A)."""

import os
from urllib.parse import urlparse

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

_LOCAL_DEV_DEFAULT_ORIGINS = [
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]

_ALLOWED_METHODS = ["GET", "POST", "PATCH", "OPTIONS"]
_ALLOWED_HEADERS = ["Authorization", "Content-Type"]


def _normalize_origin(raw: str) -> str | None:
    candidate = raw.strip().rstrip("/")
    if not candidate or candidate == "*" or "*" in candidate:
        return None
    parsed = urlparse(candidate)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None
    if parsed.path or parsed.params or parsed.query or parsed.fragment:
        return None
    return f"{parsed.scheme}://{parsed.netloc}"


def parse_allowed_origins(
    raw_origins: str | None,
    *,
    environment: str = "development",
) -> list[str]:
    """Extrai origens CORS explícitas, bloqueando wildcard `*` e falhando fechado fora de DEV."""
    env_normalized = (environment or "development").strip().lower()
    raw = (raw_origins or "").strip()
    if not raw:
        if env_normalized == "development":
            return list(_LOCAL_DEV_DEFAULT_ORIGINS)
        return []

    seen: set[str] = set()
    origins: list[str] = []
    for part in raw.split(","):
        normalized = _normalize_origin(part)
        if normalized and normalized not in seen:
            seen.add(normalized)
            origins.append(normalized)
    return origins


class DefensiveSecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Aplica cabeçalhos defensivos mínimos em todas as respostas HTTP."""

    def __init__(self, app: FastAPI, *, environment: str) -> None:
        super().__init__(app)
        self._is_dev = (environment or "development").strip().lower() == "development"

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("X-Frame-Options", "DENY")
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        forwarded_proto = request.headers.get("x-forwarded-proto", "").lower()
        if not self._is_dev or request.url.scheme == "https" or forwarded_proto == "https":
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        return response


def apply_security_middlewares(app: FastAPI) -> None:
    """Configura CORS estrito (sem wildcard) e cabeçalhos defensivos na aplicação FastAPI."""
    environment = os.getenv("VSM_ENV", "development").strip() or "development"
    allowed_origins = parse_allowed_origins(
        os.getenv("VSM_CORS_ALLOWED_ORIGINS"),
        environment=environment,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=_ALLOWED_METHODS,
        allow_headers=_ALLOWED_HEADERS,
    )
    app.add_middleware(DefensiveSecurityHeadersMiddleware, environment=environment)
