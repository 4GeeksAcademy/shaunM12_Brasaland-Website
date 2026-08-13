# Brasaland Website

Sitio corporativo público (Next.js + TypeScript): home, registro Brasa Points, pickup simulado, menú, chatbot invitado y telemetría analítica.

> Visión general: [../../README.es.md](../../README.es.md) · Inglés: [README.md](./README.md) · Pulido portfolio (shell cruzado): [../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md](../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)

## Rutas

| Ruta | Descripción |
| ---- | ----------- |
| `/` | Home corporativa (EN/ES, CTAs Brasa Points → `/register`) |
| `/register` | Registro Brasa Points — `POST` en vivo vía proxy API |
| `/menu` | Catálogo + carrito pickup simulado (sidebar de categorías) |
| `/pickup/*` | Flujo checkout pickup (mock) |
| `/application.html` | Redirección legacy → `/register` |

Widget de chat invitado en home, menú, pickup y registro (montado una vez en `SiteShell`).

## Shell e idioma

| Pieza | Rol |
| ----- | --- |
| `LanguageProvider` / `lib/language.ts` | Idioma compartido (`brasaland_lang`, default `en`) |
| `SiteShell` | Skip link, header según variante, chat una sola vez |
| Header completo | Home / menú / pickup |
| `RegisterHeader` | Registro mínimo (marca + volver) |
| Staff login | Enlace al backoffice `/login` |

## Puertos

| Modo | Website | Backoffice |
| ---- | ------- | ---------- |
| `npm run dev` local | `:3001` | `:3000` |
| Docker Compose | `:3000` | `:3001` |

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
