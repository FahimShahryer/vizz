# Vizz

Tell your story. We'll animate it.

A conversational, agent-driven animated-explainer generator.
Pick a persona, describe what you want, watch it appear, refine it by
talking. Download as MP4, GIF, or PNG.

## Repo layout

```
vizz_full_project/
├── apps/
│   ├── web/                Next.js 15 frontend (Tailwind + shadcn/ui)
│   ├── api/                FastAPI + LangChain create_agent (Python, uv)
│   ├── worker-remotion/    Node + @remotion/renderer (TS)
│   └── worker-manim/       Manim CE + ffmpeg + LaTeX (Python, uv)
├── packages/
│   └── shared-types/       Types auto-generated from FastAPI OpenAPI
├── infra/
│   ├── caddy/Caddyfile     Reverse proxy
│   └── scripts/            DB / MinIO init helpers
├── docker-compose.yml      Single-file orchestration for the whole stack
├── package.json            pnpm workspaces + Turbo (JS side)
├── pnpm-workspace.yaml
├── turbo.json
└── .env / .env.example     Secrets & config (never commit .env)
```

## Stack

| Layer | Choice |
| --- | --- |
| Agent | LangChain 1.x `create_agent` + Pydantic-typed tools + `ToolRuntime` context injection |
| LLM | OpenAI (`gpt-5.4`) via `langchain[openai]` |
| API | FastAPI ≥ 0.118 + uv + Python 3.12, SSE via `EventSourceResponse` |
| ORM | SQLAlchemy 2.0 async + asyncpg + Alembic migrations |
| Queue | Redis Streams (cross-language Python ↔ Node) |
| Workers | `worker-manim` (Python) + `worker-remotion` (Node) |
| Storage | MinIO (S3-compatible) — boto3 + @aws-sdk/client-s3 |
| Frontend | Next.js 15 + Tailwind + shadcn/ui |
| Proxy | Caddy (auto-TLS once we deploy to VPS) |
| Orchestration | Docker Compose |

## Implementation steps

We're building this in 10 testable steps. Each step ships a working
slice and a concrete test before the next step starts.

| Step | What | Test |
| --- | --- | --- |
| 1 | Repo skeleton + infra (postgres, redis, minio, caddy) | All containers healthy; psql/redis-cli/MinIO console reachable |
| 2 | FastAPI service skeleton + `/health` | `curl /api/health` returns `{db:ok, redis:ok}` |
| 3 | DB schema + Alembic + dev seed user | `alembic upgrade head`; tables exist; seed runs |
| 4 | Scene IR + minimal `create_agent` endpoint | POST `/generations` writes IR JSON to DB |
| 5 | Redis Streams queue abstraction | Job published from API; dummy worker logs + acks |
| 6 | worker-manim renders real MP4 → MinIO | Enqueue → MP4 in `vizz-renders` bucket → URL in DB |
| 7 | worker-remotion renders real MP4 → MinIO | Same flow with engine=remotion |
| 8 | Full agent tool set + SSE streaming | Live agent events stream to client; render done with URL |
| 9 | Next.js frontend (guided + freeform + chat refine) | Full user flow in browser, end to end |
| 10 | Production hardening + VPS deploy package | `docker compose -f compose.yml -f compose.prod.yml up -d` works on VPS |

## Quick start (laptop, dev mode)

```bash
# 1. Copy env template
cp .env.example .env
# (edit .env and fill OPENAI_API_KEY plus any passwords)

# 2. Build + bring everything up
docker compose build
docker compose up -d

# 3. Apply migrations + seed the dev user
docker compose exec api alembic upgrade head
docker compose exec api python -m vizz_api.scripts.seed

# 4. Open the app
#    Front-end:    http://localhost/
#    API health:   http://localhost/api/health
#    MinIO console: http://localhost:9001
```

## Deploy to VPS

See [infra/deploy.md](./infra/deploy.md) for the full guide. Short version:

```bash
# On your VPS, with .env filled in for production:
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

The prod overlay turns on auto-TLS via Caddy + Let's Encrypt, disables
`/dev/*` routes, and tightens host port exposure.

## Conventions

- Python: `uv` for dependency management; venv lives inside each Python
  app folder (`.venv/`).
- Never commit `.env`.
- All inter-service hostnames use the docker-compose service name
  (`postgres`, `redis`, `minio`, etc.), not `localhost`.
- `localhost` URLs in `.env` are only for the host laptop accessing
  services through their exposed ports.

## License

Private — © 2026.
