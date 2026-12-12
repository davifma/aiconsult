"""Testes RED/GREEN do secret scan de CI (T084)."""

import importlib.util
import pathlib

REPO_ROOT = pathlib.Path(__file__).resolve().parents[5]
VSM_ROOT = REPO_ROOT / "vsm"
SCANNER_PATH = VSM_ROOT / "scripts" / "security" / "secret_scan.py"
CI_WORKFLOW_PATH = REPO_ROOT / ".github" / "workflows" / "vsm-ci.yml"


def _load_scanner():
    assert SCANNER_PATH.is_file(), f"Missing secret scanner script: {SCANNER_PATH}"
    spec = importlib.util.spec_from_file_location("vsm_secret_scan", SCANNER_PATH)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_secret_scanner_detects_forbidden_files_and_secret_patterns(
    tmp_path: pathlib.Path,
) -> None:
    scanner = _load_scanner()

    env_file = tmp_path / ".env.local"
    env_file.write_text("VITE_SUPABASE_ANON_KEY=abc\n", encoding="utf-8")

    code_file = tmp_path / "leaky.py"
    fake_jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." + "eyJyb2xlIjoic2VydmljZV9yb2xlIn0." + "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
    code_file.write_text(
        f'TOKEN = "{fake_jwt}"\nKEY = "sb_secret_' + '1234567890abcdef1234567890"\n',
        encoding="utf-8",
    )

    findings = scanner.scan_paths([env_file, code_file], base_dir=tmp_path)
    kinds = {f["rule"] for f in findings}
    assert "forbidden_secret_file" in kinds
    assert "jwt_token" in kinds
    assert "supabase_secret_key" in kinds


def test_secret_scanner_passes_cleanly_on_tracked_vsm_repository() -> None:
    scanner = _load_scanner()
    findings = scanner.scan_git_tracked(REPO_ROOT)
    assert findings == [], f"Unexpected secret findings in tracked repo: {findings}"


def test_ci_workflow_runs_secret_scan_job_or_step() -> None:
    workflow_text = CI_WORKFLOW_PATH.read_text(encoding="utf-8")
    assert "vsm/scripts/security/secret_scan.py" in workflow_text
