# Brasaland Website

Public corporate website (Next.js + TypeScript): home, Brasa Points registration, mock pickup, menu, guest chatbot, and analytics telemetry.

> Parent overview: [../../README.md](../../README.md) · Spanish: [README.es.md](./README.es.md) · Shared validation: [../../src/README.md](../../src/README.md) · Portfolio polish (cross-app shell): [../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md](../../memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md)

## Routes

| Route | Description |
| ----- | ----------- |
| `/` | Corporate home (bilingual EN/ES, Brasa Points CTAs → `/register`) |
| `/register` | Brasa Points loyalty registration — live `POST /registrations` via API proxy |
| `/menu` | Menu catalog + mock pickup cart |
| `/pickup`, `/pickup/checkout`, `/pickup/confirmation` | Mock pickup checkout flow (`sessionStorage`) |
| `/application.html` | Legacy redirect stub → `/register` |

Guest chat widget (`CustomerChatWidget`) appears on home, menu, pickup, and register pages via shared `SiteShell` (mounted once).

## Site shell & language

| Piece | Path | Role |
| ----- | ---- | ---- |
| Language | `context/LanguageProvider.tsx`, `lib/language.ts` | Single `brasaland_lang` source (`en` default) |
| Shell | `components/site/SiteShell.tsx` | Skip link, header variant, chat once |
| Browse header | `components/home/Header.tsx` (`linkMode`) | Full nav — hash on home, `/#…` + `/menu` off-home |
| Register header | `components/site/RegisterHeader.tsx` | Minimal brand + back (no marketing nav) |
| Staff login | Header, mobile nav, footer → `NEXT_PUBLIC_BACKOFFICE_URL` `/login` | Docker default `:3001` |

## Ports

| Mode | Website | Backoffice |
| ---- | ------- | ---------- |
| Local `npm run dev` | `:3001` | `:3000` |
| Docker Compose `ui` | `:3000` | `:3001` |

Cross-app links rewrite Codespaces hosts (`…-3000…` ↔ `…-3001…`) via `lib/backoffice-url.ts`. Docker named volumes sync deps on UI start (`uis/start.sh`) when `package-lock.json` changes.

## Brasa Points registration (`/register`)

| Feature | Implementation |
| ------- | -------------- |
| Form UI | `components/register/RegisterForm.tsx`, `BirthDatePicker.tsx` |
| Copy (EN/ES) | `lib/register-content.ts` |
| Validation | Shared `validateBrasaPointsRegistration` via `lib/brasa-points-form.ts` |
| Phone input | Country dial-code prefix (+57 / +1); local number only — `lib/brasa-points-phone.ts` |
| Favorite location | Country → favorite Brasaland location (city derived server-side) |
| Date of birth | Month / year / day dropdowns — `lib/birth-date-picker.ts` |
| API client | `lib/registrations.ts` → `/api/registrations` |
| Telemetry | `registration_started`, `registration_submitted`, `registration_failed` — `lib/register-telemetry.ts` |

Staff account signup is **not** here — that lives on backoffice `/register` (`POST /auth/register`).

## Customer chat (Context 29)

| Layer | Path |
| ----- | ---- |
| Widget | `components/chat/CustomerChatWidget.tsx` |
| Client | `lib/customer-chat.ts` → `POST /api/customer/chat/query` |
| Backend | `services/api/customer_chat/` (separate from Support Agent `/agent/*`) |

Requires FastAPI + Qdrant with customer KB indexed (`brasaland_knowledge_customer`).

## Website telemetry (Context 30)

Guest-safe batch events via `lib/telemetry.ts` → `POST /api/telemetry/events`.

Covers chatbot usage, mock pickup funnel, Brasa Points CTA clicks, language toggles, section views, and registration funnel events. No PII in event properties.

Detail: [docs/telemetry/README.md](../../docs/telemetry/README.md)

## API proxy (local dev)

`next.config.mjs` rewrites (default target `http://127.0.0.1:8000`):

| Browser path | FastAPI |
| ------------ | ------- |
| `/api/registrations/*` | `/registrations/*` |
| `/api/telemetry/*` | `/telemetry/*` |
| `/api/customer/chat/*` | `/customer/chat/*` |

Override origin: `WEBSITE_API_PROXY_TARGET` or `BACKOFFICE_API_PROXY_TARGET`.

## Development

```bash
cp ../../.env.example ../../.env   # once, repo root — needs DATABASE_URL for registration submit
cd uis/website
npm install
npm run dev    # http://localhost:3001
```

Also start FastAPI (`npm run api:dev` from repo root) so registration, telemetry, and chat proxies work.

**Env (optional overrides):**

| Variable | Purpose |
| -------- | ------- |
| `NEXT_PUBLIC_REGISTRATIONS_API_BASE_URL` | Direct API base (default: same-origin `/api/registrations`) |
| `NEXT_PUBLIC_TELEMETRY_ENDPOINT` / `NEXT_PUBLIC_TELEMETRY_API_BASE_URL` | Telemetry batch target |
| `NEXT_PUBLIC_CUSTOMER_CHAT_API_BASE_URL` | Direct customer chat API (default: `/api/customer/chat/query`) |

## Brasa Points demo

1. Start API + website (see [root README — Brasa Points registration demo](../../README.md#brasa-points-registration-demo-context-31))
2. Home → Brasa Points CTA → `/register`
3. Submit valid form → thank-you panel
4. Verify row in Postgres + backoffice `/registration-analytics`

QA checklist: [docs/qa-checklist-brasa-points-registration.md](../../docs/qa-checklist-brasa-points-registration.md)

## Tests

```bash
npm run typecheck
npm run test
```

Covers registration API client mocks, shared validation parity fixture, register telemetry helpers, birth-date/phone helpers, pickup abandonment, and telemetry endpoint resolution.

## Build

```bash
npm run build && npm run start
```

**Docker note:** Compose `ui` service runs website on **port 3000** (local `npm run dev` uses **3001**).
