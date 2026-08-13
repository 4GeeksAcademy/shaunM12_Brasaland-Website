# Brasaland Website — Monorepo de Ingeniería de IA

[![4Geeks Academy](https://img.shields.io/badge/4Geeks-Academy-blue)](https://4geeksacademy.com)
[![AI Engineering](https://img.shields.io/badge/track-AI%20Engineering-green)](https://4geeksacademy.com/es/programas-de-carrera/ingenieria-ia)

Proyecto transversal Brasaland del programa **Ingeniería de IA — 4Geeks Academy**: backend FastAPI, sitio público y backoffice Next.js, utilidades TypeScript compartidas, pipelines de datos, RAG, agentes LangGraph, MCP, telemetría, chat invitado, registro Brasa Points y transports en tiempo real (SSE + WebSocket).

> Instrucciones en inglés: [README.md](./README.md)

Contexto de negocio: [CONTEXT.md](./CONTEXT.md)  
Protocolo de agentes: [agents.md](./agents.md)  
Pulido portfolio / demo: [context-32-backoffice-portfolio-polish.md](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)  
Índice de hitos: [memory-bank/historical-reference/context-index.md](./memory-bank/historical-reference/context-index.md)

---

## Mapa del repositorio

```text
├── services/api/       FastAPI — auth, inventario, incidentes, RFP, telemetría, RAG, agentes, registros
├── uis/website/        Sitio público — /register, pickup mock, chat invitado, telemetría
├── uis/backoffice/     Ops interno — inventario, reporting, knowledge, support, analytics
├── src/                Lógica TypeScript compartida (validaciones Brasa Points)
├── mcps/               Servidor MCP OAuth (incidentes + inventario)
├── data/               Datasets, evals, checkpoints (parcialmente gitignored)
├── docs/               RAG, pipelines, telemetría, forecasting
└── memory-bank/        Especificaciones por contexto/hito
```

| README | Alcance |
| ------ | ------- |
| [services/api/README.md](./services/api/README.md) | API, env, endpoints, Celery, tests |
| [uis/website/README.es.md](./uis/website/README.es.md) | Sitio público |
| [uis/backoffice/README.es.md](./uis/backoffice/README.es.md) | Backoffice |
| [src/README.md](./src/README.md) | Validaciones y transforms compartidos |
| [docs/telemetry/README.md](./docs/telemetry/README.md) | Telemetría guest + evals |
| [scripts/README.es.md](./scripts/README.es.md) | Export nocturno, CLIs |

---

## Inicio rápido

```bash
npm install
cp .env.example .env
npm run api:install && npm run api:dev          # :8000
cd uis/backoffice && npm install && npm run dev # :3000
cd uis/website && npm install && npm run dev    # :3001
```

**Puertos en Docker Compose (`ui`):** sitio **3000**, backoffice **3001** (invertidos respecto al dev local anterior).

---

## Demo showcase (5 minutos)

```bash
npm run docker:up:core   # o API + UIs por separado
npm run demo:seed        # seguro: solo rellena si falta datos (no borra inventario/telemetría)
# npm run demo:seed:wipe  # DESTRUCTIVO: truncar + reseeding — solo si lo pides explícitamente
```

Recorrido guiado (tabla completa en inglés): [README.md — 5-minute showcase demo](./README.md#5-minute-showcase-demo).

Resumen: sitio (chat / menú / registro) → backoffice **Registration Analytics**, **Website Analytics**, **Operations Analytics** → **Stock Control** → **Support** (chips: incidentes / inventario / política / memoria).

Detalle y justificación: [context-32](./memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md).

---

## Funcionalidades recientes (Context 29–32)

| Context | Entrega |
| ------- | ------- |
| **29** | Chatbot invitado en sitio público — `POST /customer/chat/query`, guardrails, 144 filas eval |
| **30** | Telemetría guest (13 eventos), evals de contrato, dashboard **`/website-analytics`** |
| **31** | Registro Brasa Points — **`/register`**, Postgres, **`POST/GET /registrations`**, **`/registration-analytics`** en vivo |
| **32** | Pulido portfolio — cabeceras ops, Stock Control, Knowledge vs Support, RFP, Operations Agent showcase, `demo:seed` seguro |

Demo registro: ver [README.md — Brasa Points registration demo](./README.md#brasa-points-registration-demo-context-31) (inglés).

Checklist QA: [docs/qa-checklist-brasa-points-registration.md](./docs/qa-checklist-brasa-points-registration.md)

---

## Rutas backoffice destacadas

| Ruta | Función |
| ---- | ------- |
| `/registration-analytics` | Analítica Brasa Points (Postgres en vivo) |
| `/website-analytics` | Embudo telemetría sitio público |
| `/operations-analytics` | KPIs ops/inventario (`GET /telemetry/report`) |
| `/inventory/products` | Stock Control — filtros y chips de atención |
| `/support` | Operations Agent — WebSocket + ruta showcase |
| `/rfp` | Workflow RFP + SSE tickets |
| `/knowledge` | Base de conocimiento (manuales RAG) |

Lista completa: [uis/backoffice/README.es.md](./uis/backoffice/README.es.md)

---

## Tests

```bash
npm run typecheck && npm test                    # src/ compartido
npm run api:test                                 # API completa
cd uis/website && npm run test                   # sitio + registro + telemetría
cd uis/backoffice && npm test                    # backoffice
```

---

## Enlaces

- [4Geeks Academy — Ingeniería de IA](https://4geeksacademy.com/es/programas-de-carrera/ingenieria-ia)
- [Cómo empezar un proyecto de código](https://4geeks.com/lesson/how-to-start-a-project)
