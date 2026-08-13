# Brasaland Website — AI Engineering Monorepo

[![4Geeks Academy](https://img.shields.io/badge/4Geeks-Academy-blue)](https://4geeksacademy.com)
[![AI Engineering](https://img.shields.io/badge/track-AI%20Engineering-green)](https://4geeksacademy.com/es/programas-de-carrera/ingenieria-ia)

Brasaland transversal project for the **4Geeks Academy AI Engineering** program: FastAPI backend, Next.js public site and backoffice, shared TypeScript utilities, data pipelines, RAG, LangGraph agents, MCP tooling, operational memory, agentic RFP workflows, and real-time transports (SSE + WebSocket).

> Spanish instructions: [README.es.md](./README.es.md)

Business context: [CONTEXT.md](./CONTEXT.md)  
Agent protocol (Cursor/AI): [agents.md](./agents.md)  
Milestone 1 spec (website + Brasa Points): [context-1-milestone-1.md](./memory-bank/historical-reference/context-1-milestone-1.md)  
Portfolio polish (headers, demo seed, Support showcase): [context-32-backoffice-portfolio-polish.md](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)  
All milestone specs: [memory-bank/historical-reference/context-index.md](./memory-bank/historical-reference/context-index.md)

---

## Repository map

```text
├── services/api/       FastAPI — auth, inventory, incidents, RFP, telemetry, reporting, knowledge, agent, customer chat, registrations
├── uis/website/        Public site — home, /register, mock pickup, guest chat, website telemetry
├── uis/backoffice/     Internal ops UI — inventory, incidents, reporting, knowledge, RFP, support (Milestones 3–10)
├── src/                Shared TypeScript business logic (Milestone 2)
├── packages/shared/    Shared Python helpers (e.g. restaurant location IDs)
├── mcps/               OAuth MCP servers — company-tools for incidents + inventory (Context 24)
├── data/               Datasets, pipeline code, RAG eval artifacts, agent checkpoint path (gitignored)
├── docs/               Design docs — RAG, pipelines, telemetry, forecasting, agent memory
├── scripts/            CLIs, nightly export, diagram render, serve helpers
├── agents/             Agent patterns (course scaffolding)
├── skills/             Reusable agent skills (course scaffolding)
└── memory-bank/        Milestone context files and working notes
```

| README | Scope |
| ------ | ----- |
| [services/api/README.md](./services/api/README.md) | API setup, env, endpoints, Celery, tests |
| [uis/backoffice/README.md](./uis/backoffice/README.md) | Backoffice routes, proxies, local dev |
| [uis/website/README.md](./uis/website/README.md) | Public website — registration, pickup, chat, telemetry |
| [src/README.md](./src/README.md) | Shared TypeScript validations and transforms |
| [docs/telemetry/README.md](./docs/telemetry/README.md) | Guest telemetry schemas, evals, dashboards |
| [mcps/brasaland-company-tools/README.md](./mcps/brasaland-company-tools/README.md) | MCP OAuth server, Playground, agent bridge |
| [scripts/README.md](./scripts/README.md) | Nightly export, analyzer CLIs |

---

## Quick start

> **Port map:** Local `npm run dev` uses backoffice **:3000** and website **:3001**. Docker Compose flips that — website **:3000**, backoffice **:3001**. Always check which mode you are in.

```bash
npm install
cp .env.example .env   # JWT_SECRET_KEY, DATABASE_URL, Qdrant, MCP, RAG keys — see template
npm run api:install
npm run api:dev          # http://127.0.0.1:8000
cd uis/backoffice && npm install && npm run dev   # http://localhost:3000
cd uis/website && npm install && npm run dev      # http://localhost:3001 (public site + /register)
```

---

## 5-minute showcase demo

Curated walkthrough for reviewers — public guest experience → live analytics in the backoffice.

### Prerequisites

```bash
cp .env.example .env   # DATABASE_URL, JWT_SECRET_KEY, Gemini/embedding keys as needed
npm run docker:up:core # or: api:dev + website + backoffice separately
npm run demo:seed      # inventory + ops/website telemetry + sample registrations
```

> **Ports:** Docker → website **:3000**, backoffice **:3001**. Local `npm run dev` flips those.

### Walkthrough

| Step | Where | What to do |
| ---- | ----- | ---------- |
| 1 | Website `/` | Open the home page — brand, EN/ES toggle, Staff login in header/footer |
| 2 | Chat widget | Ask *“What are Brasaland hours?”* or a menu/loyalty question |
| 3 | `/menu` | Browse categories via the sidebar; optionally add an item to the mock cart |
| 4 | `/register` | Optional live signup, or skip — seed already inserted demo members |
| 5 | Backoffice `/login` | Sign in with your staff account |
| 6 | **Registration Analytics** | Confirm seeded rows (Ana, Carlos, Maya, …) |
| 7 | **Website Analytics** | Chat / pickup / CTA / registration funnel from seed telemetry |
| 8 | **Operations Analytics** | Consumption, stock-outs, waste ratio, auth failures |
| 9 | **Stock Control** (`/inventory/products`) | Search / stock chips — default “Needs attention” |
| 10 | **Support** (`/support`) | Showcase chips: Live incidents → Inventory → Policy → Memory (needs MCP + Qdrant) |
| 11 | Optional | **Knowledge** (manuals-only RAG); **RFP** intake strip; **Reporting** weekly KPIs; cross-links Staff ↔ Public site |

Portfolio polish rationale: [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md).

### Demo seed details

`npm run demo:seed` is **safe by default** (fills gaps only):

1. Seeds inventory **only if the catalogue is empty**  
2. Seeds telemetry **only if `telemetry_events` is empty**  
3. Inserts Brasa Points demo registrations (skips emails that already exist)

**Destructive wipe + reseed** (inventory truncate + telemetry truncate) requires an explicit choice:

```bash
npm run demo:seed:wipe
# or: cd services/api && uv run python -m seeds.demo --wipe
```

Do not run wipe unless you intend to replace live inventory/telemetry data. Individual wipe loaders: `npm run api:inventory-seed`, `npm run api:telemetry-seed` (both pass `--wipe`). Registrations-only: `cd services/api && uv run python -m seeds.registrations`.

### Brasa Points registration demo (Context 31)

End-to-end guest signup → Postgres → backoffice analytics. Requires **`DATABASE_URL`** in root `.env`.

**Terminal 1 — API:**

```bash
npm run api:dev    # http://127.0.0.1:8000 — creates brasa_points_registrations on startup
```

**Terminal 2 — Public website:**

```bash
cd uis/website && npm run dev    # http://localhost:3001
```

**Terminal 3 — Backoffice:**

```bash
cd uis/backoffice && npm run dev    # http://localhost:3000
```

**Demo steps:**

1. Open http://localhost:3001 → click **Join Brasa Points** (hero or Brasa Points section) → `/register`
2. Complete the form (18+ DOB, accept terms). Example: `Ana Diaz`, `ana.demo@example.com`, Colombia → `+57 300 123 4567`, favorite location **Brasaland Medellín Centro**
3. Submit → thank-you panel (no “check your email” copy)
4. Verify Postgres:

```sql
SELECT id, email, country, city, created_at
FROM brasa_points_registrations
ORDER BY created_at DESC
LIMIT 5;
```

5. Log into backoffice → **Registration Analytics** (`/registration-analytics`) → confirm the new row in totals
6. Optional: legacy URL http://localhost:3001/application.html → redirects to `/register`

**Automated gates before demo:**

```bash
cd services/api && uv run pytest tests/test_registrations_post.py tests/test_registrations_get.py tests/test_registrations_validators.py -q
cd uis/website && npm run typecheck && npm run test
```

Full manual checklist: [docs/qa-checklist-brasa-points-registration.md](./docs/qa-checklist-brasa-points-registration.md)  
Spec: [context-31-brasa-points-registration.md](./memory-bank/historical-reference/context-31-brasa-points-registration.md)

### Public website — customer chat + telemetry (Context 29–30)

With API + Qdrant running:

1. Open http://localhost:3001 — chat widget on home, menu, pickup, and `/register`
2. Ask a menu/loyalty question → `POST /customer/chat/query` (customer KB collection)
3. Browse pickup or register — events batch to `/api/telemetry/events` (no PII)
4. Backoffice → **Website Analytics** (`/website-analytics`) for funnel KPIs

Spec: [context-29](./memory-bank/historical-reference/context-29-website-chatbot.md) · [context-30](./memory-bank/historical-reference/context-30-website-telemetry.md) · [docs/telemetry/README.md](./docs/telemetry/README.md)

### Full stack — Support Agent (`/support`)

Needs **FastAPI**, **Qdrant**, **MCP**, and **Postgres** (`DATABASE_URL` for agent memory).

**Docker (recommended — one command):**

```bash
cp .env.example .env   # JWT_SECRET_KEY, DATABASE_URL, MCPAUTH_REGISTRATION_SECRET, …
npm run docker:up      # API, website, backoffice, MCP, Qdrant, Redis, workers
npm run docker:smoke   # quick HTTP checks
```

Open the Support Agent at **http://localhost:3001/support** (Docker backoffice). Local npm backoffice is **http://localhost:3000/support**. MCP listens on `:8765`.

**Local dev (multi-terminal alternative):**

```bash
npm run api:dev
cd uis/backoffice && npm run dev
npm run mcp:dev
docker compose up -d qdrant
```

Support chat connects over **WebSocket** (not REST). The UI shows **Live / Reconnecting…** while streaming `token_chunk` events. The same `session_id` is stored in `localStorage` for multi-tab continuity. `POST /agent/query` remains available for API regression tests.

### Full stack — RFP dashboard (`/rfp`)

Needs **FastAPI**, **Postgres**, and backoffice (Milestone 9). Milestone 10 Part 1 adds **SSE** for new ticket notifications:

```bash
npm run api:dev
cd uis/backoffice && npm run dev
# Open /rfp — Live badge when SSE connected; new tickets arrive without full-table refresh
```

Optional smoke: `cd services/api && uv run python ../../scripts/rfp_intake_smoke.py --seed 2`

Detail: [services/api/README.md](./services/api/README.md#rfp-workflow-milestone-9)

### Full stack — Knowledge Assistant (`/knowledge`)

API + Qdrant + backoffice (reindex via API or scripts; see [docs/rag/rag-design.md](./docs/rag/rag-design.md)).

### Async reporting pipeline (DEV-55)

Redis + Celery worker for `POST /reporting/pipeline-runs` — separate from nightly export ([context-18](./memory-bank/historical-reference/context-18-message-queues-async-tasks.md)):

```bash
docker compose up -d redis
cd services/api && uv run celery -A celery_app worker --loglevel=info
```

Docker Compose services: `backend`, `ui`, `mcp`, `redis`, `qdrant` (core). Optional `--profile workers`: `celery-worker`, `flower`, `nightly-worker` — see [docker-compose.yml](./docker-compose.yml).

### Full stack — Docker Compose (recommended for parity)

From the repo root, with root `.env` configured (`cp .env.example .env`):

```bash
npm run docker:up              # everything: API, website, backoffice, MCP, redis, qdrant, workers
npm run docker:up:core         # backend + ui + mcp + redis + qdrant only (no celery/flower/nightly)
npm run docker:ps              # service status
npm run docker:logs            # tail all logs
```

| URL | Service |
| --- | ------- |
| http://localhost:3000 | Public website (Docker `ui` service) |
| http://localhost:3001 | Backoffice (Docker `ui` service) |
| http://localhost:8000/docs | FastAPI |
| http://localhost:8765 | MCP company-tools |
| http://localhost:5555 | Flower (workers profile) |

**Local dev (outside Docker)** uses the opposite UI ports: backoffice **3000**, public website **3001** — see Quick start above.

Set `FRONTEND_BASE_URL_DOCKER=http://localhost:3001` in `.env` (see `.env.example`) so auth email links target the Docker backoffice port. For MCP OAuth in Codespaces, set `MCP_RESOURCE_SERVER_URL_DOCKER` to your public forwarded `:8765` URL.

After Python changes: `docker compose restart backend` (reload is off in Docker to avoid `.venv` watch storms).

**Disk space (Codespaces):** if Redis reports `MISCONF` or builds fail, free space first:

```bash
npm run docker:clean   # prune Docker + remove host .venv/.next caches
docker compose down -v && npm run docker:up   # reset project volumes (reinstalls deps)
```

When using Docker exclusively, host `node_modules/` and `services/api/.venv` are optional (~2.5GB combined) — Docker uses named volumes instead. Keep them if you also run `npm run api:dev` locally.

**Reset from scratch:** `npm run docker:reset`

Spec: [context-14](./memory-bank/historical-reference/context-14-containerization.md)

---

## Backoffice routes (implemented)

| Route | Feature | Milestone / context |
| ----- | ------- | ------------------- |
| `/` | Dashboard | Milestone 3–4 |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Auth flows | [context-7](./memory-bank/historical-reference/context-7-authentication-and-route-restriction.md), [context-8](./memory-bank/historical-reference/context-8-authentication-flows-frontend.md) |
| `/incidents`, `/incidents/[id]` | Centralized incident manager | [context-13](./memory-bank/historical-reference/context-13-centralized-incident-manager.md) |
| `/suppliers` | Supplier directory (incl. seafood / alcohol categories) | [context-6](./memory-bank/historical-reference/context-6-supplier-directory.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |
| `/inventory/*` | Stock Control, inbound/outbound, order history | [context-11](./memory-bank/historical-reference/context-11-milestone-5-backend-inventory-management.md), [context-12](./memory-bank/historical-reference/context-12-milestone-5-backoffice-inventory-interface.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |
| `/reporting` | Weekly KPIs + manual pipeline trigger | [context-16](./memory-bank/historical-reference/context-16-milestone-6-data-pipeline-design.md), Celery [context-18](./memory-bank/historical-reference/context-18-message-queues-async-tasks.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |
| `/registration-analytics` | Brasa Points registration analytics (live Postgres via `GET /registrations`) | [context-31](./memory-bank/historical-reference/context-31-brasa-points-registration.md) |
| `/website-analytics` | Public website telemetry funnel — chat, pickup, CTAs, registration events | [context-30](./memory-bank/historical-reference/context-30-website-telemetry.md) |
| `/operations-analytics` | Ops/inventory telemetry KPIs (`GET /telemetry/report`) | [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md), Milestone 6 report API |
| `/data-processing` | Incident file analyzer UI | [context-5](./memory-bank/historical-reference/context-5-incident-file-analyzer.md) |
| `/candidates/[id]` | HR candidate detail (demo) | Milestone 3–4 |
| `/knowledge` | Company knowledge base (manuals RAG) | [context-21](./memory-bank/historical-reference/context-21-rag-knowledge-base.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |
| `/rfp`, `/rfp/[id]` | RFP intake, draft, approval, final document + live SSE ticket feed | [context-27 P1–P3](./memory-bank/historical-reference/context-27-milestone-9-rfp-intake-routing-p1.md), SSE [context-28 P1](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-sse-p1.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |
| `/support` | Operations Agent — **WebSocket** streaming, interrupt, memory coaching, showcase chips | [context-23](./memory-bank/historical-reference/context-23-support-agent-langgraph-p1.md)–[26](./memory-bank/historical-reference/context-26-milestone-8-agent-memory.md), WS [context-28 P2](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-websocket-chat-streaming-p2.md), polish [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |

Route/proxy conventions: [context-22](./memory-bank/historical-reference/context-22-route-conventions.md).

---

## Deliverables by milestone

Status reflects work through **Milestone 9** (RFP agentic workflow on `main`) and **Milestone 10** (real-time: RFP SSE + Support WebSocket chat). See milestone table below.

| Milestone | Status | Summary | Key paths / specs |
| --------- | ------ | ------- | ----------------- |
| **0** | Done | Dev environment, monorepo tooling | Root `package.json`, `.env.example` |
| **1** | Done | Corporate website + Brasa Points registration (`/register`, live API) | `uis/website/`, [qa-checklist-milestone-1.md](./docs/qa-checklist-milestone-1.md), [qa-checklist-brasa-points-registration.md](./docs/qa-checklist-brasa-points-registration.md) |
| **2** | Done | Shared TypeScript business logic | `src/`, `npm run typecheck`, `npm test` |
| **3–4** | Done | Backoffice Next.js ops shell | `uis/backoffice/` |
| **5** | Done | Backend — auth, suppliers, inventory, incidents | `services/api/`, contexts 6–7, 11–13 |
| **6** | Done | Telemetry capture, Prefect pipeline, reporting APIs + UI | `services/api/telemetry/`, `reporting/`, [PIPELINE_DESIGN.md](./docs/pipelines/PIPELINE_DESIGN.md), contexts 15–16 |
| **7** | Done | RAG knowledge base — Qdrant, embed, retrieve, `/knowledge` | `services/api/knowledge/`, `docs/rag/`, `docs/company-knowledge-base/`, [context-21](./memory-bank/historical-reference/context-21-rag-knowledge-base.md) |
| **8** | Done | Agent memory (MEM-092) — propose, confirm, audit, inject | `services/api/agent/memory/`, [memory-design.md](./docs/agent/memory-design.md), [context-26](./memory-bank/historical-reference/context-26-milestone-8-agent-memory.md) |
| **9** | Done | Agentic RFP workflow — intake/routing, draft generation, HITL approval, final document | `services/api/rfp/`, `uis/backoffice/app/rfp/`, [context-27 P1](./memory-bank/historical-reference/context-27-milestone-9-rfp-intake-routing-p1.md)–[P3](./memory-bank/historical-reference/context-27-milestone-9-rfp-approval-document-p3.md) |
| **10 P1** | Done | RFP SSE — `rfp_ticket_created` on `/rfp` dashboard (refetch-then-SSE, dedupe) | `services/api/rfp/sse.py`, `uis/backoffice/lib/rfp-sse.ts`, [context-28 P1](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-sse-p1.md) |
| **10 P2** | Done | Support WebSocket chat — token streaming, interrupt, reconnect, multi-tab fan-out | `services/api/agent/chat_*.py`, `uis/backoffice/lib/agent-chat-ws.ts`, [context-28 P2](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-websocket-chat-streaming-p2.md) |
| **29** | Done | Public website customer chatbot — guest KB (EN+ES), guardrails, 144 eval rows | `services/api/customer_chat/`, `uis/website/components/chat/`, [context-29](./memory-bank/historical-reference/context-29-website-chatbot.md) |
| **30** | Done | Public website telemetry — 13 guest events, contract evals, `/website-analytics` | `uis/website/lib/telemetry.ts`, [context-30](./memory-bank/historical-reference/context-30-website-telemetry.md), [docs/telemetry/README.md](./docs/telemetry/README.md) |
| **31** | Done | Brasa Points registration — Postgres, `/register`, live analytics, funnel telemetry | `services/api/registrations/`, [context-31](./memory-bank/historical-reference/context-31-brasa-points-registration.md) |
| **32** | Done | Portfolio polish — ops headers, Stock Control UX, Support showcase path, safe `demo:seed` | [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |

### Cross-cutting workstreams (also shipped)

| Workstream | What it adds | Spec |
| ---------- | ------------ | ---- |
| **Error handling** | API error shapes, backoffice display | [context-9](./memory-bank/historical-reference/context-9-error-handling.md) |
| **Unit testing** | API + UI test suites | [context-10](./memory-bank/historical-reference/context-10-unit-testing.md) |
| **Containerization** | Docker Compose stack | [context-14](./memory-bank/historical-reference/context-14-containerization.md) |
| **Nightly export (DEV-53)** | Telemetry export + pipeline trigger script | [context-17](./memory-bank/historical-reference/context-17-background-processes-nightly-telemetry.md), `npm run api:nightly-export` |
| **Sales forecasting** | Random Forest on consolidated sales CSV | [context-19](./memory-bank/historical-reference/context-19-sales-forecasting-regression.md), [docs/forecasting/](./docs/forecasting/) |
| **Model evaluation** | Learning curve, walk-forward CV, report | [context-20](./memory-bank/historical-reference/context-20-evaluating-regression-model.md) |
| **Public customer chat** | Guest widget on website; `POST /customer/chat/query`; separate from Support Agent | [context-29](./memory-bank/historical-reference/context-29-website-chatbot.md) |
| **Website telemetry** | Guest event capture, contract evals, `/website-analytics` dashboard | [context-30](./memory-bank/historical-reference/context-30-website-telemetry.md) |
| **Brasa Points registration** | Guest `POST /registrations`, `/register` form, live `/registration-analytics` | [context-31](./memory-bank/historical-reference/context-31-brasa-points-registration.md) |
| **Portfolio polish** | Showcase headers, Operations Analytics, inventory/supplier demo UX, Support Operations Agent path, safe demo seed | [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md) |

### Agent stack (Milestones 7–8 + SEC/MCP)

Built incrementally on `/agent/query` and `/support`:

| Layer | Deliverable | Spec |
| ----- | ----------- | ---- |
| **LangGraph P1** | Graph migration, SQLite checkpoint, `POST /agent/query`, `/support` UI | [context-23 P1](./memory-bank/historical-reference/context-23-support-agent-langgraph-p1.md) |
| **LangGraph P2** | Rule-based classifier, incident/inventory tools, routing evals | [context-23 P2](./memory-bank/historical-reference/context-23-support-agent-langgraph-p2.md) |
| **MCP company-tools** | OAuth MCP server; agent incidents via MCP | [context-24](./memory-bank/historical-reference/context-24-mcp-company-tools.md), `mcps/brasaland-company-tools/` |
| **Guardrails (SEC-114)** | Input/content/security layers, output validation, observability | [context-25](./memory-bank/historical-reference/context-25-securing-agents-harness-guardrails.md) |
| **Agent memory (MEM-092)** | Postgres episodic store, two-turn propose→confirm, denylist, evidence cycles A–D | [context-26](./memory-bank/historical-reference/context-26-milestone-8-agent-memory.md) |

**Memory architecture (short):** Postgres `agent_memory_entries` + audit log; pending proposals in LangGraph checkpoint (`thread_id` on request); explicit `read_memory()` / `write_memory()` — not vector memory, not chat log. `/knowledge/query` unchanged.

**New in Milestone 8 (representative paths):**

- `services/api/agent/memory/` — store, classifier, denylist, proposal inference, location hints  
- `docs/agent/memory-design.md`, `docs/agent/memory-evidence.md`  
- `uis/backoffice/lib/support-memory-coaching.ts` — approve-phrase UI on `/support`  
- Tests: `services/api/tests/pipelines/test_agent_memory*.py`

### Real-time transports (Milestone 10)

| Surface | Transport | Endpoint / module | Spec |
| ------- | --------- | ----------------- | ---- |
| RFP dashboard `/rfp` | **SSE** (server → client) | `GET /rfp/events/stream` via `/api/rfp/events/stream`; `rfp-sse.ts` | [context-28 P1](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-sse-p1.md) |
| Support chat `/support` | **WebSocket** (bidirectional) | `WS /agent/chat/ws` via `/api/agent/chat/ws?session_id=&access_token=`; `agent-chat-ws.ts` | [context-28 P2](./memory-bank/historical-reference/context-28-milestone-10-real-time-systems-websocket-chat-streaming-p2.md) |

- **`POST /agent/query`** remains for regression; `/support` UI uses WebSocket.
- RFP uses SSE only; support chat uses WebSocket only — do not mix transports.
- Chat persistence: Postgres `agent_chat_sessions` / `agent_chat_messages`; LangGraph checkpoint still keyed by `session_id` (= `thread_id`).

---

## API surface (high level)

| Prefix | Purpose |
| ------ | ------- |
| `/auth`, `/users` | JWT auth, password reset |
| `/suppliers` | Supplier directory (TinyDB) |
| `/incidents` | CRUD, analyze, export |
| `/inventory` | Products and stock orders (Postgres) |
| `/telemetry` | Event ingest + inventory report + **`GET /telemetry/report/website`** |
| `/registrations` | Brasa Points guest `POST` (public, rate-limited) + staff `GET` (JWT) |
| `/customer/chat` | Public website chatbot — `POST /customer/chat/query` (no JWT) |
| `/reporting` | Weekly KPIs; `POST /reporting/pipeline-runs` → Celery |
| `/tasks/{task_id}` | Async task status |
| `/knowledge/query`, `/knowledge/reindex` | RAG (Qdrant) |
| `/rfp/*` | Milestone 9 — PDF intake, draft, approval, final document, trace |
| `/rfp/events/stream` | Milestone 10 P1 — SSE `rfp_ticket_created` (JWT via `authorizedFetch`, not `EventSource`) |
| `/agent/query` | LangGraph support agent (optional `thread_id`); REST fallback — `/support` UI uses WebSocket |
| `/agent/chat/ws` | Milestone 10 P2 — Support chat WebSocket (JWT in `access_token` query param) |

Detail: [services/api/README.md](./services/api/README.md).

---

## Design documentation

| Doc | Topic |
| --- | ----- |
| [agents.md](./agents.md) | Agent operating protocol (context triggers, protected paths, pre-commit) |
| [docs/rag/rag-design.md](./docs/rag/rag-design.md) | RAG architecture, indexing, retrieval |
| [docs/agent/memory-design.md](./docs/agent/memory-design.md) | Agent memory Q1–Q5, denylist, lifecycle |
| [docs/agent/memory-evidence.md](./docs/agent/memory-evidence.md) | Evidence cycles A–D |
| [docs/pipelines/PIPELINE_DESIGN.md](./docs/pipelines/PIPELINE_DESIGN.md) | Milestone 6 ETL / Prefect pipeline |
| [docs/telemetry/README.md](./docs/telemetry/README.md) | Guest telemetry events, eval fixtures, dashboard pointers |
| [docs/telemetry/telemetry-plan.md](./docs/telemetry/telemetry-plan.md) | Telemetry schemas and KPIs (Milestone 6) |
| [docs/forecasting/README.md](./docs/forecasting/README.md) | Sales forecast notebook + metrics |
| [docs/diagrams/mermaid/](./docs/diagrams/mermaid/) | Architecture diagrams (RAG, support agent, pipeline) |

---

## Testing

```bash
# Shared TypeScript (Milestone 2)
npm run typecheck && npm test

# Brasa Points registration + website telemetry (Context 31 + 30)
cd services/api && uv run pytest \
  tests/test_registrations_post.py tests/test_registrations_get.py \
  tests/test_registrations_validators.py tests/test_telemetry_website_events.py -q
cd uis/website && npm run typecheck && npm run test

# Customer chat eval harness (Context 29 — 144 JSON rows)
cd services/api && uv run pytest tests/pipelines/test_customer_eval_json.py -q

# API (includes memory, agent, guardrails, RAG pipelines)
npm run api:test

# Agent memory regression gate (MEM-092)
cd services/api && uv run pytest tests/pipelines/test_agent_memory*.py tests/test_agent_api.py -q

# RFP workflow + SSE (M9 + M10 P1)
cd services/api && uv run pytest tests/test_rfp_sse.py tests/pipelines/test_rfp_e2e.py -q

# Support WebSocket chat (M10 P2)
cd services/api && uv run pytest tests/test_agent_chat_ws.py -q

# MCP server
npm run mcp:test

# Backoffice
cd uis/backoffice && npm test

# Backoffice real-time client tests
cd uis/backoffice && npm test -- --run tests/agent-chat-ws.test.ts tests/rfp-sse.test.ts
```

---

## Root npm scripts (reference)

| Script | Action |
| ------ | ------ |
| `npm run docker:up` | Full Compose stack (API, UI, MCP, Redis, Qdrant, workers) |
| `npm run docker:up:core` | Core only — no Celery/Flower/nightly |
| `npm run docker:smoke` | HTTP smoke test for running containers |
| `npm run docker:clean` | Prune Docker + delete host `.venv`/`.next` caches |
| `npm run docker:ps` / `docker:logs` / `docker:down` / `docker:reset` | Ops helpers |
| `npm run api:dev` | FastAPI on `:8000` (local, outside Docker) |
| `npm run api:seed` / `api:inventory-seed` / `api:incidents-seed` / `api:telemetry-seed` | Demo data |
| `npm run mcp:dev` | MCP company-tools on `:8765` (local, outside Docker) |
| `npm run api:nightly-export` | DEV-53 nightly telemetry export |
| `npm run diagrams:render` | Render Mermaid diagrams under `docs/diagrams/` |

---

## Links

- [4Geeks Academy — AI Engineering](https://4geeksacademy.com/es/programas-de-carrera/ingenieria-ia)
- [How to start a coding project](https://4geeks.com/lesson/how-to-start-a-project)

---

## Contributors

Template lineage from the 4Geeks Academy AI Engineering program ([@marcogonzalo](https://www.linkedin.com/in/marcogonzalo), [@alezanchezr](https://x.com/alesanchezr), and contributors).  
[AI Engineering Course](https://4geeksacademy.com/en/career-programs/ai-engineering) · [GitHub org](https://github.com/4geeksacademy)
