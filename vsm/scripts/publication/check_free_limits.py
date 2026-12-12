#!/usr/bin/env python3
"""Gate formal de limites gratuitos e custo mensal zero (T117 — Parcela A, NFR-019 a NFR-021).

Valida que a configuração declarada para a Experimentação Online Restrita respeita
estritamente os limites gratuitos do Northflank Developer Sandbox, Supabase Free e
Cloudflare Pages Free, bloqueando qualquer recurso tarifado sem autorização comercial.
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import re
import sys
from typing import Any

REQUIRED_GATE_ENV_VARS: tuple[str, ...] = (
    "VSM_GATE_NORTHFLANK_PLAN",
    "VSM_GATE_NORTHFLANK_COMPUTE_PLAN",
    "VSM_GATE_NORTHFLANK_SERVICES",
    "VSM_GATE_NORTHFLANK_VOLUMES",
    "VSM_GATE_NORTHFLANK_ADDONS",
    "VSM_GATE_NORTHFLANK_EGRESS_GATEWAY",
    "VSM_GATE_NORTHFLANK_AUTO_CI",
    "VSM_GATE_BILLING_ALERTS",
    "VSM_GATE_SUPABASE_PLAN",
    "VSM_GATE_CLOUDFLARE_PLAN",
)


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return int(raw.strip())


def default_config_from_env() -> dict[str, Any]:
    return {
        "northflank_plan": os.getenv("VSM_GATE_NORTHFLANK_PLAN", "developer_sandbox"),
        "northflank_compute_plan": os.getenv("VSM_GATE_NORTHFLANK_COMPUTE_PLAN", "nf-compute-20"),
        "northflank_services_count": _env_int("VSM_GATE_NORTHFLANK_SERVICES", 1),
        "northflank_nvme_volumes_count": _env_int("VSM_GATE_NORTHFLANK_VOLUMES", 0),
        "northflank_addons_count": _env_int("VSM_GATE_NORTHFLANK_ADDONS", 0),
        "northflank_egress_gateway_enabled": _env_bool("VSM_GATE_NORTHFLANK_EGRESS_GATEWAY", False),
        "northflank_auto_ci_enabled": _env_bool("VSM_GATE_NORTHFLANK_AUTO_CI", False),
        "northflank_billing_alerts_enabled": _env_bool("VSM_GATE_BILLING_ALERTS", True),
        "supabase_plan": os.getenv("VSM_GATE_SUPABASE_PLAN", "free"),
        "cloudflare_pages_plan": os.getenv("VSM_GATE_CLOUDFLARE_PLAN", "free"),
        "commercial_opening_authorized": _env_bool("VSM_GATE_COMMERCIAL_AUTHORIZED", False),
    }


def evaluate_free_limits(
    *,
    vsm_root: pathlib.Path,
    config: dict[str, Any],
) -> dict[str, Any]:
    """Avalia conformidade estrita com o perfil de custo mensal zero na experimentação restrita."""
    violations: list[dict[str, str]] = []

    if str(config.get("northflank_plan", "")).strip().lower() != "developer_sandbox":
        violations.append(
            {
                "code": "northflank_paid_plan",
                "message": "Northflank deve permanecer estritamente em Developer Sandbox (custo zero).",
            }
        )
    if str(config.get("northflank_compute_plan", "")).strip().lower() != "nf-compute-20":
        violations.append(
            {
                "code": "northflank_compute_exceeds_sandbox_profile",
                "message": "Perfil computacional aprovado é nf-compute-20 (0.2 vCPU / 512 MB RAM).",
            }
        )
    if int(config.get("northflank_services_count", 0)) != 1:
        violations.append(
            {
                "code": "northflank_services_count_invalid",
                "message": "Apenas 1 serviço backend (vsm-backend) está autorizado no Sandbox.",
            }
        )
    if int(config.get("northflank_nvme_volumes_count", 0)) > 0:
        violations.append(
            {
                "code": "northflank_nvme_volume_not_allowed",
                "message": "Volumes persistentes NVMe são tarifados e proibidos no modo custo zero.",
            }
        )
    if int(config.get("northflank_addons_count", 0)) > 0:
        violations.append(
            {
                "code": "northflank_addon_not_allowed",
                "message": "Addons Northflank não devem ser criados (banco permanece no Supabase Free).",
            }
        )
    if bool(config.get("northflank_egress_gateway_enabled", False)):
        violations.append(
            {
                "code": "northflank_egress_gateway_not_allowed",
                "message": "Egress Gateway dedicado gera custo mensal e está proibido.",
            }
        )
    if bool(config.get("northflank_auto_ci_enabled", False)):
        violations.append(
            {
                "code": "northflank_auto_ci_must_be_disabled",
                "message": "CI automático do Northflank deve permanecer desativado para preservar cota.",
            }
        )
    if not bool(config.get("northflank_billing_alerts_enabled", False)):
        violations.append(
            {
                "code": "northflank_billing_alerts_missing",
                "message": "Alertas de faturamento (billing alerts) são obrigatórios antes do deploy.",
            }
        )
    if str(config.get("supabase_plan", "")).strip().lower() != "free":
        violations.append(
            {
                "code": "supabase_paid_plan",
                "message": "Supabase deve permanecer no plano Free durante a experimentação restrita.",
            }
        )
    if str(config.get("cloudflare_pages_plan", "")).strip().lower() != "free":
        violations.append(
            {
                "code": "cloudflare_paid_plan",
                "message": "Cloudflare Pages deve permanecer no plano Free durante a experimentação restrita.",
            }
        )
    if bool(config.get("commercial_opening_authorized", False)):
        violations.append(
            {
                "code": "commercial_opening_not_permitted_on_sandbox",
                "message": "Developer Sandbox e Supabase Free não são autorizados para abertura comercial.",
            }
        )

    dockerfile_path = vsm_root / "backend" / "Dockerfile"
    if not dockerfile_path.is_file():
        violations.append(
            {
                "code": "missing_backend_dockerfile",
                "message": "backend/Dockerfile ausente.",
            }
        )
    else:
        dockerfile_text = dockerfile_path.read_text(encoding="utf-8")
        if "--workers 1" not in dockerfile_text:
            violations.append(
                {
                    "code": "dockerfile_worker_count_unbounded",
                    "message": "Dockerfile deve fixar --workers 1 para compatibilidade com 512 MB RAM.",
                }
            )
        if not re.search(r"(?m)^USER\s+(?!root\b)\S+", dockerfile_text):
            violations.append(
                {
                    "code": "dockerfile_runs_as_root",
                    "message": "Dockerfile deve executar como usuário não-root.",
                }
            )

    return {
        "passed": len(violations) == 0,
        "monthly_target_usd": 0,
        "violations": violations,
    }


def evaluate_free_limits_from_env(
    *,
    vsm_root: pathlib.Path,
    require_explicit_env: bool = False,
) -> dict[str, Any]:
    """Avalia limites gratuitos a partir do ambiente; em modo estrito bloqueia declarações ausentes."""
    if require_explicit_env:
        missing = [
            name for name in REQUIRED_GATE_ENV_VARS if not (os.getenv(name) or "").strip()
        ]
        if missing:
            return {
                "passed": False,
                "monthly_target_usd": 0,
                "violations": [
                    {
                        "code": "missing_free_limits_declaration",
                        "message": (
                            "Variáveis obrigatórias de declaração de limites gratuitos ausentes no "
                            f"Environment: {', '.join(missing)}"
                        ),
                    }
                ],
            }
    return evaluate_free_limits(vsm_root=vsm_root, config=default_config_from_env())


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Gate de limites gratuitos e custo mensal zero (T117 Parcela A)."
    )
    parser.add_argument(
        "--require-explicit-env",
        action="store_true",
        help="Falha fechado caso alguma variável VSM_GATE_* não seja declarada explicitamente.",
    )
    args = parser.parse_args()
    vsm_root = pathlib.Path(__file__).resolve().parents[2]
    result = evaluate_free_limits_from_env(
        vsm_root=vsm_root,
        require_explicit_env=args.require_explicit_env,
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
