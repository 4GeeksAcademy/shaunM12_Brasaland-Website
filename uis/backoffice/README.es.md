# Brasaland Backoffice

App interna Next.js + TypeScript (incidentes, proveedores, inventario, reporting, knowledge, support, RFP, analytics).

> Visión general: [../../README.es.md](../../README.es.md) · API: [../../services/api/README.md](../../services/api/README.md) · Inglés: [README.md](./README.md) · Pulido portfolio: [../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md](../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)

## Rutas principales

| Ruta | Propósito |
| ---- | --------- |
| `/` | Pipeline de talento (tracker 4Geeks) |
| `/registration-analytics` | Brasa Points — datos en vivo vía `GET /registrations` |
| `/website-analytics` | Telemetría sitio público — chat, pickup, CTAs, registro |
| `/operations-analytics` | Analytics de operaciones — consumo, quiebres, merma, auth |
| `/incidents`, `/suppliers`, `/inventory/*` | Ops core (M5–M6); Stock Control con filtros |
| `/reporting` | KPIs semanales + pipeline Celery |
| `/knowledge` | Base de conocimiento (manuales RAG) + reindex (Qdrant) |
| `/support` | **Operations Agent** — chat WebSocket + chips showcase (Qdrant + MCP) |
| `/rfp`, `/rfp/[id]` | Proposal Intake + workspace + feed SSE |
| `/login`, `/register`, … | Auth staff (no confundir con `/register` del sitio público) |

## Desarrollo

Ver [README.md](./README.md) (inglés) para terminales API, Redis/Celery, MCP y tabla de proxies.

```bash
npm run api:dev
cd uis/backoffice && npm run dev    # http://localhost:3000
cd uis/website && npm run dev       # http://localhost:3001 (app aparte)
```

Proxies incluyen `/api/registrations/*`, `/api/telemetry/*`, `/api/rfp/*`, `/api/agent/*`.

Datos demo seguros: `npm run demo:seed` (raíz del monorepo). Justificación del pulido: [context-32](../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md).

## Build

```bash
npm run build && npm run start
```
