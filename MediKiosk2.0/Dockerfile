FROM python:3.11-slim AS builder

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    UV_PYTHON=/usr/local/bin/python3 \
    UV_PYTHON_DOWNLOADS=never \
    UV_NO_MANAGED_PYTHON=1

# Install uv
COPY --from=ghcr.io/astral-sh/uv:0.12.19 /uv /uvx /bin/

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project --python /usr/local/bin/python3

COPY . .
RUN uv sync --frozen --no-dev --python /usr/local/bin/python3

FROM python:3.11-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PATH="/app/.venv/bin:$PATH"

RUN groupadd -r medikiosk && useradd -r -g medikiosk -d /app medikiosk && \
    mkdir -p /app/data/storage && chown -R medikiosk:medikiosk /app

WORKDIR /app
COPY --from=builder --chown=medikiosk:medikiosk /app /app

USER medikiosk
RUN /app/.venv/bin/python -c "import sys, uvicorn, medikiosk.api.app, boto3, asyncpg; print(sys.executable, sys.version)" && \
    /app/.venv/bin/uvicorn --version
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')" || exit 1

CMD ["uvicorn", "medikiosk.api.app:create_app", "--factory", "--host", "0.0.0.0", "--port", "8000"]
