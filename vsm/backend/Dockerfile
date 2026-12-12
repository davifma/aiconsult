# syntax=docker/dockerfile:1.7

FROM python:3.12-slim AS builder

COPY --from=ghcr.io/astral-sh/uv:0.13.13 /uv /uvx /bin/

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never

WORKDIR /app

COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-install-project --no-cache


FROM python:3.12-slim AS runtime

ARG VSM_APP_VERSION=
ARG NF_GIT_SHA=
ARG VSM_ENV=production

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH" \
    PORT=8000 \
    VSM_APP_VERSION="${VSM_APP_VERSION}" \
    NF_GIT_SHA="${NF_GIT_SHA}" \
    VSM_ENV="${VSM_ENV}"

RUN groupadd --gid 10001 --system vsm \
    && useradd --uid 10001 --gid 10001 --system --no-create-home --shell /usr/sbin/nologin vsm

WORKDIR /app

COPY --from=builder --chown=vsm:vsm /app/.venv /app/.venv
COPY --chown=vsm:vsm app ./app

USER vsm

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["python", "-c", "import os, urllib.request; port = os.getenv('PORT', '8000'); urllib.request.urlopen(f'http://127.0.0.1:{port}/health', timeout=3)"]

CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
