FROM node:22-bookworm-slim AS web
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng && rm -rf /var/lib/apt/lists/*
# For full production mode (APP_ENV=production), also install clamav above and set CLAMAV_COMMAND=clamscan.
COPY backend/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY backend/ /app/backend/
COPY --from=web /build/dist /app/frontend/dist
RUN useradd --create-home --uid 10001 medshield && mkdir -p /app/data/vault && chown -R medshield:medshield /app/data
USER medshield
ENV DATA_DIR=/app/data PYTHONUNBUFFERED=1 PORT=8000
WORKDIR /app/backend
EXPOSE 8000
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips=*"]
