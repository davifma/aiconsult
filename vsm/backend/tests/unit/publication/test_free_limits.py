"""Testes RED/GREEN do gate de limites gratuitos (T117 — Parcela A)."""

import importlib.util
import pathlib

import pytest

VSM_ROOT = pathlib.Path(__file__).resolve().parents[4]
GATE_PATH = VSM_ROOT / "scripts" / "publication" / "check_free_limits.py"


def _load_gate():
    assert GATE_PATH.is_file(), f"Missing free limits gate script: {GATE_PATH}"
    spec = importlib.util.spec_from_file_location("vsm_check_free_limits", GATE_PATH)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_free_limits_gate_passes_for_approved_zero_cost_sandbox_profile() -> None:
    gate = _load_gate()
    result = gate.evaluate_free_limits(
        vsm_root=VSM_ROOT,
        config={
            "northflank_plan": "developer_sandbox",
            "northflank_compute_plan": "nf-compute-20",
            "northflank_services_count": 1,
            "northflank_nvme_volumes_count": 0,
            "northflank_addons_count": 0,
            "northflank_egress_gateway_enabled": False,
            "northflank_auto_ci_enabled": False,
            "northflank_billing_alerts_enabled": True,
            "supabase_plan": "free",
            "cloudflare_pages_plan": "free",
            "commercial_opening_authorized": False,
        },
    )
    assert result["passed"] is True, result["violations"]
    assert result["violations"] == []


def test_free_limits_gate_blocks_paid_resources_or_missing_billing_alerts() -> None:
    gate = _load_gate()
    result = gate.evaluate_free_limits(
        vsm_root=VSM_ROOT,
        config={
            "northflank_plan": "pay_as_you_go",
            "northflank_compute_plan": "nf-compute-50",
            "northflank_services_count": 2,
            "northflank_nvme_volumes_count": 1,
            "northflank_addons_count": 1,
            "northflank_egress_gateway_enabled": True,
            "northflank_auto_ci_enabled": True,
            "northflank_billing_alerts_enabled": False,
            "supabase_plan": "pro",
            "cloudflare_pages_plan": "pro",
            "commercial_opening_authorized": False,
        },
    )
    assert result["passed"] is False
    violation_codes = {v["code"] for v in result["violations"]}
    assert "northflank_paid_plan" in violation_codes
    assert "northflank_nvme_volume_not_allowed" in violation_codes
    assert "northflank_egress_gateway_not_allowed" in violation_codes
    assert "northflank_billing_alerts_missing" in violation_codes
    assert "supabase_paid_plan" in violation_codes


def test_free_limits_strict_env_fails_closed_when_declarations_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Codex P2-4: --require-explicit-env deve falhar fechado se VSM_GATE_* não forem informadas."""
    gate = _load_gate()
    for var in (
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
    ):
        monkeypatch.delenv(var, raising=False)

    result = gate.evaluate_free_limits_from_env(vsm_root=VSM_ROOT, require_explicit_env=True)
    assert result["passed"] is False
    violation_codes = {v["code"] for v in result["violations"]}
    assert "missing_free_limits_declaration" in violation_codes
