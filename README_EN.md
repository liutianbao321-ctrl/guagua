# Guagua

Guagua is a community preview of an AI-first Chinese divination application built with React, FastAPI, AgentScope and DashScope Qwen models.

The repository contains source code only. There is no official hosted demo.

## Features

- Lightweight Liuyao and Meihua casting
- Three response personas
- Text, palm, face and home-layout consultation flows
- AgentScope skills and streaming SSE responses
- Qwen text and vision model integration
- Follow-up conversations anchored to the original hexagram
- Local SQLite history and local file storage by default

## Important boundary

This community edition is intended for local, single-user use. It does not include authentication, tenant isolation, public API rate limiting, billing, production deployment configuration or an exact professional casting engine. Do not expose it directly to the public internet.

## Quick start

Requirements: Python 3.11+, Node.js 20+, pnpm, uv and a DashScope API key.

```bash
cp .env.example .env
# Add DASHSCOPE_API_KEY to .env

uv sync --project apps/api
pnpm install
pnpm dev:api
# In another terminal:
pnpm dev:web
```

Open `http://127.0.0.1:5173`.

## Disclaimer

This project is for software engineering education, traditional-culture research and entertainment only. It does not provide medical, psychological, legal, financial or other professional advice, and it makes no guarantee about predictive accuracy. See [DISCLAIMER.md](DISCLAIMER.md).

## License

Source code is licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE), [SECURITY.md](SECURITY.md), [PRIVACY.md](PRIVACY.md) and [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) for additional information.

