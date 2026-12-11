import pathlib
import re


BACKEND_ROOT = pathlib.Path(__file__).resolve().parents[1]
DOCKERFILE = BACKEND_ROOT / "Dockerfile"
DOCKERIGNORE = BACKEND_ROOT / ".dockerignore"


def test_backend_dockerfile_is_multistage_non_root_and_portable() -> None:
    assert DOCKERFILE.is_file(), "backend/Dockerfile must exist (T142)"
    content = DOCKERFILE.read_text(encoding="utf-8")

    from_stages = re.findall(r"(?m)^FROM\s+.+", content)
    assert len(from_stages) >= 2, "Dockerfile must use multi-stage build"
    assert any("python:3.12" in stage for stage in from_stages), "Must target Python 3.12"
    assert "uv" in content and "--locked" in content, "Must install dependencies via uv with lockfile"
    assert re.search(r"(?m)^USER\s+(?!root\b)\S+", content), "Container must run as non-root user"
    assert re.search(r"(?m)^EXPOSE\s+8000\b", content), "Container must expose port 8000"
    assert "uvicorn" in content and "app.main:app" in content
    assert "127.0.0.1:54321" not in content, "Must not depend on local Supabase"
    assert "SERVICE_ROLE" not in content and "BOOTSTRAP" not in content, "Must not embed secrets"


def test_backend_dockerignore_excludes_local_runtime_and_test_artifacts() -> None:
    assert DOCKERIGNORE.is_file(), "backend/.dockerignore must exist (T142)"
    lines = {
        line.strip()
        for line in DOCKERIGNORE.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    }
    for required_entry in (".venv", ".pytest_cache", "tests", ".env", ".env.*"):
        assert required_entry in lines, f".dockerignore must exclude {required_entry}"
