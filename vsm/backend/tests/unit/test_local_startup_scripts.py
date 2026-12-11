import pathlib


VSM_ROOT = pathlib.Path(__file__).resolve().parents[3]
INICIAR_VSM = VSM_ROOT / "scripts" / "Iniciar-VSM.ps1"
START_LOCAL = VSM_ROOT / "scripts" / "start-local.ps1"


def test_iniciar_vsm_loads_supabase_env_for_backend_and_validates_setup_status() -> None:
    content = INICIAR_VSM.read_text(encoding="utf-8")

    assert "status" in content and "--output" in content and "env" in content, (
        "Iniciar-VSM.ps1 must query local Supabase configuration via 'supabase status --output env'"
    )
    for required_var in (
        "VSM_SUPABASE_URL",
        "VSM_SUPABASE_ANON_KEY",
        "VSM_SUPABASE_SERVICE_ROLE_KEY",
        "VSM_INITIAL_CONSULTANT_CODE",
    ):
        assert required_var in content, (
            f"Iniciar-VSM.ps1 must pass {required_var} to the local Uvicorn process"
        )

    assert "/api/consultant/setup-status" in content, (
        "Iniciar-VSM.ps1 must verify backend-to-Supabase connectivity via /api/consultant/setup-status"
    )
    assert "VITE_SUPABASE_URL" in content and "VITE_SUPABASE_ANON_KEY" in content, (
        "Iniciar-VSM.ps1 must keep frontend/.env.local synchronized with public Supabase config"
    )


def test_start_local_avoids_full_descriptor_set_acl_and_validates_setup_status() -> None:
    content = START_LOCAL.read_text(encoding="utf-8")

    assert "Set-Acl" not in content, (
        "start-local.ps1 must update only DACL (FileSecurity / SetAccessControl) to avoid SeSecurityPrivilege errors on OneDrive"
    )
    assert "/api/consultant/setup-status" in content, (
        "start-local.ps1 must validate /api/consultant/setup-status before reporting readiness"
    )
