# Brasaland Backoffice

App interna Next.js + TypeScript (incidentes, proveedores, inventario, reporting, knowledge, support, RFP, analytics).

> Visión general: [../../README.es.md](../../README.es.md) · API: [../../services/api/README.md](../../services/api/README.md) · Inglés: [README.md](./README.md)

## Rutas principales

| Ruta | Propósito |
| ---- | --------- |
| `/` | Pipeline de talento (tracker 4Geeks) |
| `/registration-analytics` | Brasa Points — datos en vivo vía `GET /registrations` |
| `/website-analytics` | Telemetría sitio público — chat, pickup, CTAs, registro |
| `/incidents`, `/suppliers`, `/inventory/*` | Ops core (M5–M6) |
| `/reporting` | KPIs semanales + pipeline Celery |
| `/knowledge` | RAG + reindex (Qdrant) |
| `/support` | Agente support — chat **WebSocket** (Qdrant + MCP para incidentes) |
| `/rfp`, `/rfp/[id]` | Workflow RFP + feed SSE de tickets |
| `/login`, `/register`, … | Auth staff (no confundir con `/register` del sitio público) |

## Desarrollo

Ver [README.md](./README.md) (inglés) para terminales API, Redis/Celery, MCP y tabla de proxies.

```bash
npm run api:dev
cd uis/backoffice && npm run dev    # http://localhost:3000
cd uis/website && npm run dev       # http://localhost:3001 (app aparte)
```

Proxies incluyen `/api/registrations/*`, `/api/telemetry/*`, `/api/rfp/*`, `/api/agent/*`.

## Build

```bash
npm run build && npm run start
```
