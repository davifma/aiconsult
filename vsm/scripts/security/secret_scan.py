#!/usr/bin/env python3
"""Secret scan determinístico para o pipeline VSM CI (T084 — NFR-009, NFR-013).

Verifica arquivos versionados no repositório contra padrões de credenciais reais,
chaves privadas, tokens JWT, chaves Supabase/Cloudflare/Northflank e arquivos
proibidos (`.env.local`, `.vsm-runtime`, `bootstrap-code`).
"""

from __future__ import annotations

import pathlib
import re
import subprocess
import sys
from typing import Iterable

FORBIDDEN_FILE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(^|/)\.env(\.[^/]+)?$", re.IGNORECASE),
    re.compile(r"(^|/)\.vsm-runtime(/|$)", re.IGNORECASE),
    re.compile(r"(^|/)bootstrap-code$", re.IGNORECASE),
    re.compile(r"\.(pem|key|p12|pfx)$", re.IGNORECASE),
)

ALLOWED_ENV_EXAMPLES: frozenset[str] = frozenset({".env.example", ".env.sample", ".env.template"})

SECRET_CONTENT_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("private_key_block", re.compile(r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----")),
    (
        "jwt_token",
        re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"),
    ),
    ("supabase_secret_key", re.compile(r"\bsb_secret_[A-Za-z0-9_-]{16,}\b")),
    ("supabase_personal_token", re.compile(r"\bsbp_[A-Za-z0-9]{20,}\b")),
    ("github_pat", re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b")),
    ("github_fine_grained_pat", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{30,}\b")),
    ("aws_access_key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    (
        "hardcoded_service_role_assignment",
        re.compile(
            r"""(?i)VSM_SUPABASE_SERVICE_ROLE_KEY\s*=\s*["']?(?!\s*$|\$\{|synthetic|dummy|example|changeme|placeholder)[A-Za-z0-9._-]{20,}"""
        ),
    ),
)

SKIP_EXTENSIONS: frozenset[str] = frozenset(
    {
        ".png",
        ".jpg",
        ".jpeg",
        ".gif",
        ".webp",
        ".ico",
        ".woff",
        ".woff2",
        ".ttf",
        ".pdf",
        ".mp4",
        ".webm",
        ".zip",
        ".lock",
    }
)


def _is_forbidden_filename(rel_posix: str) -> bool:
    name = rel_posix.rsplit("/", 1)[-1]
    if name in ALLOWED_ENV_EXAMPLES:
        return False
    return any(pattern.search(rel_posix) for pattern in FORBIDDEN_FILE_PATTERNS)


def scan_paths(
    paths: Iterable[pathlib.Path],
    *,
    base_dir: pathlib.Path,
) -> list[dict[str, str | int]]:
    """Varre arquivos fornecidos e retorna lista de achados sem imprimir valores sensíveis."""
    findings: list[dict[str, str | int]] = []
    for path in paths:
        if not path.is_file():
            continue
        try:
            rel_posix = path.resolve().relative_to(base_dir.resolve()).as_posix()
        except ValueError:
            rel_posix = path.as_posix()

        if _is_forbidden_filename(rel_posix):
            findings.append({"file": rel_posix, "line": 0, "rule": "forbidden_secret_file"})
            continue

        if path.suffix.lower() in SKIP_EXTENSIONS:
            continue

        try:
            content = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue

        for line_no, line in enumerate(content.splitlines(), start=1):
            for rule_name, pattern in SECRET_CONTENT_PATTERNS:
                if pattern.search(line):
                    findings.append({"file": rel_posix, "line": line_no, "rule": rule_name})
    return findings


def scan_git_tracked(repo_root: pathlib.Path) -> list[dict[str, str | int]]:
    """Varre todos os arquivos rastreados pelo Git em `vsm/` e `.github/workflows/`."""
    result = subprocess.run(
        ["git", "ls-files", "-z", "vsm", ".github/workflows"],
        cwd=str(repo_root),
        capture_output=True,
        check=True,
    )
    rel_paths = [
        entry.decode("utf-8")
        for entry in result.stdout.split(b"\x00")
        if entry
    ]
    abs_paths = [repo_root / rel for rel in rel_paths]
    return scan_paths(abs_paths, base_dir=repo_root)


def main() -> int:
    repo_root = pathlib.Path(__file__).resolve().parents[3]
    findings = scan_git_tracked(repo_root)
    if findings:
        print(f"SECRET_SCAN_FAILED: {len(findings)} achado(s) bloqueante(s):", file=sys.stderr)
        for item in findings:
            print(
                f"  - {item['file']}:{item['line']} [{item['rule']}]",
                file=sys.stderr,
            )
        return 1
    print("SECRET_SCAN_PASSED: zero credenciais ou arquivos proibidos detectados.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
