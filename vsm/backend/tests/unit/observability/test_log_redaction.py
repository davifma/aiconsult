"""Testes RED/GREEN de redação segura de logs (T038 — Parcela A)."""

import io
import logging

from app.observability.logging import SensitiveDataRedactionFilter, configure_safe_logging, redact_sensitive_text


def test_redact_sensitive_text_masks_tokens_secrets_urls_and_emails() -> None:
    synthetic_jwt = ".".join(["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9", "eyJzdWIiOiIxMjMifQ", "sig123456"])
    synthetic_sb_key = "sb_" + "secret_synthetic_999999999"
    sample = (
        f"Authorization: Bearer {synthetic_jwt} "
        f"apikey={synthetic_sb_key} "
        '{"bootstrap_code": "boot-secret-abc", "password": "MyPassword123!", '
        '"invitation_token": "tok_raw_1234567890abcdef", '
        '"token_hash": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"} '
        "https://vsm.pages.dev/?invite=raw-invite-secret-token "
        "user=consultor.teste@vsm.invalid"
    )
    redacted = redact_sensitive_text(sample)

    for forbidden in (
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
        "sig123456",
        synthetic_sb_key,
        "boot-secret-abc",
        "MyPassword123!",
        "tok_raw_1234567890abcdef",
        "a" * 64,
        "raw-invite-secret-token",
        "consultor.teste@vsm.invalid",
    ):
        assert forbidden not in redacted

    assert "[REDACTED]" in redacted


def test_logging_filter_redacts_formatted_records_and_args() -> None:
    stream = io.StringIO()
    logger = logging.getLogger("vsm.test.redaction")
    logger.handlers.clear()
    logger.propagate = False
    logger.setLevel(logging.INFO)

    handler = logging.StreamHandler(stream)
    handler.addFilter(SensitiveDataRedactionFilter())
    handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    logger.addHandler(handler)

    synthetic_bearer = "Bearer " + ".".join(["eyJhbGciOiJIUzI1NiJ9", "eyJ1IjoxfQ", "abcdef123456"])
    logger.info(
        "Auth failed for %s with %s and bootstrap_code=%s",
        "pessoa@vsm.invalid",
        synthetic_bearer,
        "secret-bootstrap-987",
    )

    output = stream.getvalue()
    assert "pessoa@vsm.invalid" not in output
    assert "eyJhbGciOiJIUzI1NiJ9" not in output
    assert "secret-bootstrap-987" not in output
    assert "[REDACTED]" in output


def test_logging_filter_redacts_exception_tracebacks_before_formatting() -> None:
    """Codex P1: logger.exception() deve redigir segredos/PII no traceback antes da emissão."""
    stream = io.StringIO()
    logger = logging.getLogger("vsm.test.redaction.exc")
    logger.handlers.clear()
    logger.propagate = False
    logger.setLevel(logging.ERROR)

    handler = logging.StreamHandler(stream)
    handler.addFilter(SensitiveDataRedactionFilter())
    handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    logger.addHandler(handler)

    synthetic_bearer = "Bearer " + ".".join(["eyJhbGciOiJIUzI1NiJ9", "eyJ1IjoyfQ", "excSig999999"])
    try:
        raise RuntimeError(
            f"Upstream failure password=synthetic-secret-987 {synthetic_bearer} user=vitima@vsm.invalid"
        )
    except RuntimeError:
        logger.exception("Request failed")

    output = stream.getvalue()
    assert "synthetic-secret-987" not in output
    assert "excSig999999" not in output
    assert "vitima@vsm.invalid" not in output
    assert "[REDACTED]" in output


def test_logging_filter_preserves_uvicorn_access_formatter_args_and_redacts_path() -> None:
    """Codex P2: preserva a tupla de 5 argumentos esperada por uvicorn.logging.AccessFormatter."""
    from uvicorn.logging import AccessFormatter

    stream = io.StringIO()
    logger = logging.getLogger("uvicorn.access")
    original_handlers = list(logger.handlers)
    original_propagate = logger.propagate
    original_level = logger.level
    try:
        logger.handlers.clear()
        logger.propagate = False
        logger.setLevel(logging.INFO)

        handler = logging.StreamHandler(stream)
        handler.addFilter(SensitiveDataRedactionFilter())
        handler.setFormatter(
            AccessFormatter('%(client_addr)s - "%(request_line)s" %(status_code)s', use_colors=False)
        )
        logger.addHandler(handler)

        logger.info(
            '%s - "%s %s HTTP/%s" %d',
            "127.0.0.1:54321",
            "GET",
            "/?invite=raw-secret-access-token&email=teste@vsm.invalid",
            "1.1",
            200,
        )

        output = stream.getvalue()
        assert "127.0.0.1:54321" in output
        assert "200" in output
        assert "raw-secret-access-token" not in output
        assert "teste@vsm.invalid" not in output
        assert "[REDACTED]" in output
    finally:
        logger.handlers[:] = original_handlers
        logger.propagate = original_propagate
        logger.setLevel(original_level)


def test_configure_safe_logging_is_idempotent_and_attaches_filter() -> None:
    configure_safe_logging()
    configure_safe_logging()

    root_logger = logging.getLogger()
    redaction_filters = [
        flt for flt in root_logger.filters if isinstance(flt, SensitiveDataRedactionFilter)
    ]
    assert len(redaction_filters) == 1
