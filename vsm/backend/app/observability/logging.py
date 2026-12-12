"""Redação segura de logs estruturados sem segredos ou PII (T038 — Parcela A)."""

import logging
import re
import sys
import traceback
from typing import Any

_REDACTED = "[REDACTED]"

_REDACTION_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    # Bearer tokens e cabeçalhos Authorization
    (
        re.compile(r"(?i)(authorization\s*[:=]\s*bearer\s+)[^\s\"',;]+"),
        rf"\1{_REDACTED}",
    ),
    (
        re.compile(r"(?i)\b(bearer\s+)[A-Za-z0-9\-._~+/]+=*"),
        rf"\1{_REDACTED}",
    ),
    # JWTs (header.payload.signature)
    (
        re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b"),
        _REDACTED,
    ),
    # Chaves Supabase / tokens com prefixos conhecidos
    (
        re.compile(r"\b(?:sb_secret|sb_publishable|sbp)_[A-Za-z0-9_-]{10,}\b"),
        _REDACTED,
    ),
    # Parâmetro ?invite=<token> em URLs
    (
        re.compile(r"(?i)([?&]invite=)[^&\s\"']+"),
        rf"\1{_REDACTED}",
    ),
    # Pares chave/valor sensíveis em JSON ou texto (apikey, password, bootstrap_code, invitation_token, token_hash)
    (
        re.compile(
            r'(?i)(["\']?(?:apikey|api_key|service_role_key|anon_key|password|senha|bootstrap_code|invitation_token|token_hash|access_token|refresh_token)["\']?\s*[:=]\s*["\']?)([^"\'\s,}&]+)'
        ),
        rf"\1{_REDACTED}",
    ),
    # Hashes SHA-256 hexadecimais de 64 caracteres (ex.: token_hash)
    (
        re.compile(r"\b[0-9a-fA-F]{64}\b"),
        _REDACTED,
    ),
    # Endereços de e-mail (minimização de PII em logs operacionais)
    (
        re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
        _REDACTED,
    ),
)


def redact_sensitive_text(text: str) -> str:
    """Remove tokens Bearer, JWTs, chaves, senhas, códigos de bootstrap, convites e e-mails."""
    sanitized = text
    for pattern, replacement in _REDACTION_PATTERNS:
        sanitized = pattern.sub(replacement, sanitized)
    return sanitized


def _sanitize_arg(value: Any) -> Any:
    if isinstance(value, str):
        return redact_sensitive_text(value)
    if isinstance(value, dict):
        return {k: _sanitize_arg(v) for k, v in value.items()}
    if isinstance(value, tuple):
        return tuple(_sanitize_arg(item) for item in value)
    if isinstance(value, list):
        return [_sanitize_arg(item) for item in value]
    return value


class SensitiveDataRedactionFilter(logging.Filter):
    """Filtro de logging que redige segredos e PII na mensagem e nos argumentos do registro."""

    def filter(self, record: logging.LogRecord) -> bool:
        if (
            record.name == "uvicorn.access"
            and isinstance(record.args, tuple)
            and len(record.args) == 5
        ):
            if isinstance(record.msg, str):
                record.msg = redact_sensitive_text(record.msg)
            record.args = _sanitize_arg(record.args)
        else:
            try:
                rendered = record.getMessage()
                record.msg = redact_sensitive_text(rendered)
                record.args = ()
            except Exception:
                if isinstance(record.msg, str):
                    record.msg = redact_sensitive_text(record.msg)
                if record.args:
                    record.args = _sanitize_arg(record.args)
        if record.exc_info:
            exc_info = sys.exc_info() if record.exc_info is True else record.exc_info
            if isinstance(exc_info, tuple) and exc_info[0] is not None:
                formatted_exc = "".join(traceback.format_exception(*exc_info)).rstrip("\n")
                record.exc_text = redact_sensitive_text(formatted_exc)
            record.exc_info = None
        elif record.exc_text:
            record.exc_text = redact_sensitive_text(record.exc_text)
        if record.stack_info:
            record.stack_info = redact_sensitive_text(record.stack_info)
        return True


def configure_safe_logging() -> None:
    """Anexa filtro idempotente de redação segura aos loggers raiz, uvicorn e httpx."""
    target_names = ("", "uvicorn", "uvicorn.error", "uvicorn.access", "httpx")
    for name in target_names:
        logger = logging.getLogger(name)
        if not any(isinstance(flt, SensitiveDataRedactionFilter) for flt in logger.filters):
            logger.addFilter(SensitiveDataRedactionFilter())
        for handler in logger.handlers:
            if not any(isinstance(flt, SensitiveDataRedactionFilter) for flt in handler.filters):
                handler.addFilter(SensitiveDataRedactionFilter())
