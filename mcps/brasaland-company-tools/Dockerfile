FROM python:3.12-slim

WORKDIR /app

ENV UV_LINK_MODE=copy

RUN pip install --no-cache-dir uv

COPY pyproject.toml uv.lock README.md ./
COPY src ./src

EXPOSE 8765

CMD ["sh", "-c", "uv sync --frozen --no-dev && uv run brasaland-company-tools"]
