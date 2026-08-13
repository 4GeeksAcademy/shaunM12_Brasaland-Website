# Website & backoffice telemetry

Telemetry design docs and eval fixtures for Milestone 6 ingest plus public website instrumentation (Context 30) and Brasa Points funnel events (Context 31).

> Parent: [../../README.md](../../README.md) · Spec: [context-30](../../memory-bank/historical-reference/context-30-website-telemetry.md) · Ops dashboard polish: [context-32](../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)

## Key files

| File | Purpose |
| ---- | ------- |
| [telemetry-plan.md](./telemetry-plan.md) | Milestone 6 plan — ingest, storage, KPI definitions |
| [event-schemas.json](./event-schemas.json) | Allowlists per domain (`website_public`, inventory, …) |
| [../data/eval/website-telemetry-contracts.json](../data/eval/website-telemetry-contracts.json) | Contract eval rows (valid + invalid guest events) |

## Public website (`website_public`)

**13 guest event types** (no PII in properties): chatbot, mock pickup funnel, Brasa Points CTA, language toggle, section views, and registration funnel (`registration_started`, `registration_submitted`, `registration_failed`).

| Layer | Path |
| ----- | ---- |
| Client | `uis/website/lib/telemetry.ts`, `register-telemetry.ts` |
| Ingest | `POST /telemetry/events` (proxied as `/api/telemetry/events` on website + backoffice) |
| Report | `GET /telemetry/report/website` |
| Dashboard | Backoffice `/website-analytics` |

Registration metrics stay on **`/registration-analytics`** (Postgres registrations) — do not merge with website telemetry dashboard.

Ops / inventory KPIs live on **`/operations-analytics`** (`GET /telemetry/report`) — separate from weekly **`/reporting`**.

## Tests

```bash
cd services/api && uv run pytest tests/test_telemetry_website_events.py -q
cd uis/website && npm run test -- tests/telemetry.test.ts tests/register-telemetry.test.ts
```
