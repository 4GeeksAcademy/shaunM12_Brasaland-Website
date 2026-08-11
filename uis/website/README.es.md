# Brasaland Website

Sitio corporativo público (Next.js + TypeScript): home, registro Brasa Points, pickup simulado, menú, chatbot invitado y telemetría analítica.

> Visión general: [../../README.es.md](../../README.es.md) · Inglés: [README.md](./README.md)

## Rutas

| Ruta | Descripción |
| ---- | ----------- |
| `/` | Home corporativa (EN/ES, CTAs Brasa Points → `/register`) |
| `/register` | Registro Brasa Points — `POST` en vivo vía proxy API |
| `/menu` | Catálogo + carrito pickup simulado |
| `/pickup/*` | Flujo checkout pickup (mock) |
| `/application.html` | Redirección legacy → `/register` |

Widget de chat invitado en home, menú, pickup y registro.

## Registro Brasa Points

- Validación compartida con el backend (`src/utils/validations.ts`)
- País → teléfono con prefijo (+57 / +1) → sede favorita (ciudad derivada en servidor)
- Fecha de nacimiento: selectores mes / año / día
- Telemetría: `registration_started`, `registration_submitted`, `registration_failed`

El registro de **cuenta staff** es en backoffice `/register` — no confundir.

## Chat invitado y telemetría

- Chat: `POST /api/customer/chat/query` (Context 29)
- Telemetría: `POST /api/telemetry/events` — 13 eventos guest sin PII (Context 30)

Detalle: [docs/telemetry/README.md](../../docs/telemetry/README.md)

## Desarrollo

```bash
cp ../../.env.example ../../.env
cd uis/website && npm install && npm run dev   # http://localhost:3001
npm run api:dev   # desde la raíz — API en :8000
```

## Tests

```bash
npm run typecheck && npm run test
```

Checklist QA: [docs/qa-checklist-brasa-points-registration.md](../../docs/qa-checklist-brasa-points-registration.md)
