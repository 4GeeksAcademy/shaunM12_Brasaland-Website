# Context 31 — Brasa Points Registration Integration

**Ticket:** Persist Brasa Points loyalty signups to Postgres; expose guest POST + backoffice GET; migrate static form to Next.js `/register`  
**Type:** Postgres domain module + public API + website form + backoffice data wiring + registration funnel telemetry  
**Branch:** `brasa-points-registration` (suggested)  
**Status:** ✅ **Complete** — decisions **D1–D31 locked 2026-08-11**; phases **P31-0…P31-6 complete**  
**Depends on:** [context-1-milestone-1.md](./context-1-milestone-1.md), [context-22-route-conventions.md](./context-22-route-conventions.md), [context-29-website-chatbot.md](./context-29-website-chatbot.md) (D17/D18 copy only — no graph changes), [context-30-website-telemetry.md](./context-30-website-telemetry.md) (extend `website_public` only), [context-15-backend-storage.md](./context-15-backend-storage.md), `memory-bank/techContext.md`  
**Companion docs:** `src/types/models.ts`, `src/utils/validations.ts`, `docs/telemetry/event-schemas.json`, `data/eval/brasa-points-validation-cases.json`, `docs/qa-checklist-brasa-points-registration.md`, `docs/qa-checklist-milestone-1.md`  
**Stakeholders:** Brasaland Digital (public site + backoffice ops)

> **Reproduction:** This file is the single source of truth for Brasa Points registration integration. Implement phases **P31-0…P31-6** in order. Do not reopen locked decisions **D1–D31** without updating this file. **Do not** change Support Agent (`/agent/*`), customer chat graph (`/customer/chat/*`), or merge `/registration-analytics` with `/website-analytics`.

> **Authority rule:** Milestone 1 field requirements live in **context-1**; route/proxy rules in **context-22**; guest telemetry rules in **context-30**; ordering/alcohol copy in **context-29 D17/D18**. This context adds **`/registrations`** API + **`/register`** UI only.

> **Naming collision guard:** Backoffice staff auth uses `POST /auth/register` and route `/register` on **`uis/backoffice`**. Brasa Points uses **`POST /registrations`** (bare FastAPI mount) and **`/register`** on **`uis/website`** only. These are different apps — never conflate them in docs or clients.

> **Context-30 supersession:** After P31-4/P31-5, `brasa_points_cta_clicked` **`cta_target`** defaults to **`/register`** (not `/application.html`). See context-30 implementation-defaults footnote — do not reopen context-30 D1–D16 for that string change alone.

---

## Ticket brief

Today Brasa Points registration is **client-only**:

- Home CTAs → `/application.html` (`BrasaPointsSection.tsx`, `HeroSection.tsx`)
- Static form in `uis/website/public/application.html` + `validation.js` — validates locally, **simulated submit** (no API)
- Shared TS model + validation: `BrasaPointsRegistration`, `validateBrasaPointsRegistration`
- Backoffice `/registration-analytics` reads **`SAMPLE_REGISTRATIONS`** via `getRegistrations()` in `registration-core/data-source.ts`
- Telemetry: `brasa_points_cta_clicked` exists (context-30); **no registration submit events**
- **No** `POST /registrations` in `services/api/` today

**Goal:** Guest submits from **`/register`** → Postgres → backoffice dashboard shows **live** aggregates.

### Core acceptance criteria (non-negotiable)

1. Guest can submit a valid registration from **`/register`**; row persists in Postgres.
2. Invalid submissions return **field-level errors**; duplicate email returns **409** with guest-safe copy (no account enumeration).
3. Backoffice **`/registration-analytics`** shows **live** data (not sample-only).
4. Public website never exposes backoffice; **`POST /registrations`** is guest-safe, rate-limited, and never logs full PII.
5. Registration telemetry fires **without PII** in properties.
6. Home + register copy aligns with **context-29 D17** (mock pickup live; delivery/app coming soon) and **D18** (no alcohol points).
7. Context-30 website telemetry pytest + context-29 customer evals remain green (no graph/harness edits).

---

## Locked decisions (D1–D31)

| ID | Decision | Locked |
|----|----------|--------|
| **D1** | Registration UI: Next.js **`/register`** on `uis/website`; **`application.html`** → redirect stub only | ✅ |
| **D2** | Public write API: **`POST /registrations`** — bare mount, no JWT, rate-limited; proxied as **`/api/registrations`** | ✅ |
| **D3** | Backoffice read API: JWT **`GET /registrations`** via backoffice proxy; **do not** extend telemetry report APIs | ✅ |
| **D4** | Storage: Postgres **`brasa_points_registrations`**; SQLModel; fields align with **`BrasaPointsRegistration`** | ✅ |
| **D5** | Validation: server mirrors **`validateBrasaPointsRegistration`**; business rules enforced on server | ✅ |
| **D6** | Duplicate email: **409** + guest-safe message; **`unique index on lower(email)`**; no upsert | ✅ |
| **D7** | PII: no full PII in logs/telemetry; minimal **201**; full rows on JWT GET only | ✅ |
| **D8** | Website proxy: **`/api/registrations/*`** rewrite in **website + backoffice** `next.config.mjs` | ✅ |
| **D9** | CTA targets: all loyalty CTAs → **`/register`**; **`brasa_points_cta_clicked.cta_target`** → **`/register`** | ✅ |
| **D10** | Copy alignment: register order notice follows **context-29 D17** (pickup live; delivery/app soon) | ✅ |
| **D11** | Backoffice data source: **`getRegistrations()`** → **`authorizedFetch("/api/registrations")`**; samples for tests only | ✅ |
| **D12** | Telemetry: add **`registration_started`**, **`registration_submitted`**, **`registration_failed`** to **`website_public`** | ✅ |
| **D13** | Success UX: inline thank-you on **`/register`** after **201**; no redirect; no fake email copy | ✅ |
| **D14** | Seeds: optional manual **`seeds/registrations.py`**; **no** startup auto-seed; **no** prod fake data | ✅ |
| **D15** | Eval/tests: API pytest + website vitest + telemetry contract updates; Playwright deferred | ✅ |
| **D16** | Location/city v1: legacy **`validation-shared`** geography (5 cities); string favorite location; **no `location_id`** | ✅ |
| **D17** | Email normalization: **`strip()` + `lower()`** before validate/store | ✅ |
| **D18** | 422 shape: **`{ valid: false, errors: { ... } }`** camelCase keys; **never** FastAPI `detail[]` | ✅ |
| **D19** | Validation parity: **`data/eval/brasa-points-validation-cases.json`** + pytest + vitest | ✅ |
| **D20** | Router auth split: single router; **POST public**; **GET** route-level **`get_current_user`** | ✅ |
| **D21** | PII read access: **`get_current_user`** (any logged-in backoffice user), **not** `require_admin` | ✅ |
| **D22** | Sample data scope: only **registration-analytics** goes live; **data-processing** samples **untouched** | ✅ |
| **D23** | Schema strategy: **`ensure_registrations_schema()`** + SQLModel; **no Alembic** v1 | ✅ |
| **D24** | Hero telemetry: hero emits **`brasa_points_cta_clicked`** with **`section_id: "hero"`** | ✅ |
| **D25** | Telemetry sync: schema/fixtures/tests updated **same PR** as instrumentation; context-30 supersession note only | ✅ |
| **D26** | Static asset lifecycle: **`application.html`** redirect stub; **`vercel.json`** kept; M1 QA → **`/register`**; **`validation.js` frozen** | ✅ |
| **D27** | i18n: **`uis/website/lib/register-content.ts`** owns EN/ES copy | ✅ |
| **D28** | Reference date: dashboard default **today (UTC)**; **`?referenceDate=`** override kept | ✅ |
| **D29** | JSON casing: API wire **camelCase**; DB columns **snake_case** | ✅ |
| **D30** | Rate limit: **10 POST/min/IP**; separate bucket; env **`REGISTRATIONS_RATE_LIMIT_IP_PER_MIN`** | ✅ |
| **D31** | Micro-defaults: DOB date-only UTC age parity · phone strip-only · favorite **`""→null`** · GET all rows · pytest truncate/isolate | ✅ |

### Implementation defaults (do not reopen without context update)

| Topic | Locked default |
|-------|----------------|
| Domain module | `services/api/registrations/` — `models.py`, `schemas.py`, `validators.py`, `repository.py`, `routes.py`, `rate_limit.py` |
| ORM pattern | SQLModel + `ensure_registrations_schema(session)` in lifespan (mirror `rfp/models.py`, `telemetry/models.py`) |
| Request/response JSON | **camelCase** on wire (`Field(alias=...)`) — intentional exception to default FastAPI snake_case for this guest form |
| DB columns | **snake_case** (`full_name`, `date_of_birth`, …) |
| `createdAt` | Server-set UTC ISO-8601 on insert; client must not supply |
| Email | `strip()` + `lower()` before validate, uniqueness check, and storage |
| Phone | `strip()` only — store as submitted; validate format, do not reformat to E.164 |
| DOB | Store as **date**; age calc **UTC**, same algorithm as **`calculateAge()`** in `validations.ts` |
| Optional fields | `favoriteBrasalandLocation`: `""` → `null`; `dietaryPreferences: []` allowed |
| POST 201 body | `{ "id": "<uuid>", "createdAt": "<iso>" }` only |
| POST 422 body | `{ "valid": false, "errors": { "<camelCaseField>": "<message>" } }` |
| POST 409 body | `{ "message": "<guest-safe duplicate copy>" }` |
| POST 429 body | `{ "message": "Too many registration attempts. Please try again later." }` |
| GET list | All rows, `createdAt` desc; **no pagination** v1 (~10k soft ceiling before future context) |
| Rate limit | **10/min/IP**; separate in-process bucket from customer chat; `reset_registrations_rate_limits_for_tests()` |
| Duplicate message (EN) | “This email is already registered for Brasa Points. Sign in at the restaurant or contact hello@brasaland.com for help.” |
| Order notice (D10 EN) | “Want to place an order? Use **Pickup** on this website or call your favorite location. Delivery and the mobile app are coming soon.” |
| Register i18n | `uis/website/lib/register-content.ts` — not `validation.js` |
| Static legacy | `application.html` redirect stub; `validation.js` frozen (no new features) |
| Hero CTA | `brasa_points_cta_clicked` with `section_id: "hero"`, `cta_target: "/register"` |
| Brasa Points section CTA | `section_id: "brasa-points"`, `cta_target: "/register"` |
| Agent memory | Never ingest registration payloads (`brasa_points_pii` denylist stays) |
| Pytest DB | Truncate `brasa_points_registrations` per module/fixture; no seed dependency |

---

## Scope

### In scope (P31-0…P31-6)

| Phase | Area | Target |
|-------|------|--------|
| **P31-0** | Gate | Prerequisites + D1–D31 locked in this file |
| **P31-1** | API write | SQLModel + `ensure_registrations_schema` + `POST /registrations` + validators + rate limit + pytest |
| **P31-2** | API read + backoffice | `GET /registrations` + proxies + `getRegistrations()` live fetch |
| **P31-3** | Website form | `/register` EN/ES + client validation + POST via proxy + thank-you (D13) |
| **P31-4** | Migration | CTAs, `application.html` redirect, copy (D9, D10, D26) |
| **P31-5** | Telemetry | 3 new events + instrumentation + contract eval updates (D12, D24, D25) |
| **P31-6** | QA | Manual checklist + README demo script |

### Out of scope

- Earning/redemption at POS, wallet, or pickup checkout
- Email verification / welcome email provider (optional stretch only)
- Merging `/registration-analytics` with `/website-analytics` (context-30 **D6**)
- Changing Support Agent or customer chat **graph/harness** behavior
- Real payment or order-linked points
- Unifying registration city model with **`restaurant-locations.ts`** / pickup `location_id` (D16 — future context)
- Playwright E2E for registration (manual QA only in v1)
- Extending `GET /telemetry/report/website` with registration metrics
- Wiring **`data-processing`** sample data to live API (D22)
- Alembic migrations in v1 (D23)

---

## Prerequisite gate (P31-0)

- [x] Decision table **D1–D31** locked in this file (2026-08-11)
- [x] **`DATABASE_URL`** available for registration API tests (verified P31-1)
- [ ] Context-30 website telemetry **green** (proxy + client patterns to mirror)
- [ ] Shared validation tests green: `tests/validations.test.ts`
- [ ] Backoffice auth green — `authorizedFetch` works for new `/api/registrations` proxy
- [ ] Context-29 customer evals green (no harness edits planned)

---

## Architecture

### Surfaces (do not conflate)

| Surface | Route | Auth | Purpose |
|---------|-------|------|---------|
| Backoffice staff auth | `POST /auth/register` | Public | Create **staff** user (context-7/8) |
| **Brasa Points signup** | **`POST /registrations`** | **Public (rate-limited)** | Guest loyalty enrollment |
| **Brasa Points list** | **`GET /registrations`** | **JWT (`get_current_user`)** | Backoffice analytics source |
| Website form | **`/register`** (`uis/website`) | None | Guest UI |
| Static legacy | `/application.html` | None | Redirect stub after P31-4 |

### Data flow — guest submit

```text
/register (Next.js client)
  → validateBrasaPointsRegistration (src/utils/validations.ts)
  → POST /api/registrations (website next.config rewrite)
  → FastAPI POST /registrations
      → check_registration_rate_limit(ip)
      → validate_registration(payload)  [Python port of validations.ts]
      → normalize email (strip + lower)
      → INSERT brasa_points_registrations
  → 201 { id, createdAt }
  → thank-you UI (D13)
  → track("registration_submitted", { language, page_path, field_count })
```

### Data flow — backoffice analytics

```text
/registration-analytics (login required via middleware)
  → buildRegistrationDashboard()
  → getRegistrations() → authorizedFetch GET /api/registrations
  → backoffice next.config rewrite → FastAPI GET /registrations (JWT)
  → buildRegistrationReport() (src/utils/transformations.ts) — unchanged aggregation
```

### Proxy map (context-22)

| Client origin | Browser path | FastAPI mount |
|---------------|--------------|---------------|
| Website | `/api/registrations` | `/registrations` |
| Backoffice | `/api/registrations` | `/registrations` |

Both `uis/website/next.config.mjs` and `uis/backoffice/next.config.mjs` add the rewrite. Env: `WEBSITE_API_PROXY_TARGET` / `BACKOFFICE_API_PROXY_TARGET`.

### Router registration (D20)

```python
# main.py — NO dependencies=_protected on mount
app.include_router(registrations_router, prefix="/registrations")

# routes.py
@router.post("")  # public — no get_current_user
@router.get("", dependencies=[Depends(get_current_user)])
```

---

## Database schema (D4)

**Table:** `brasa_points_registrations`

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | Server-generated |
| `full_name` | text | Required |
| `email` | text | Required; stored normalized; unique index `lower(email)` |
| `phone` | text | Required; trimmed |
| `country` | text | `Colombia` \| `United States` |
| `city` | text | Must match `City` union (D16) |
| `favorite_brasaland_location` | text nullable | Optional; `""` → `null` |
| `dietary_preferences` | JSONB | String array |
| `how_did_you_find_us` | text | Discovery channel enum |
| `date_of_birth` | date | Stored; never in telemetry |
| `accepts_program_terms` | boolean | Must be true on insert |
| `wants_email_offers` | boolean | Default false |
| `created_at` | timestamptz | Server default now() |

**Indexes:** unique on `lower(email)`; optional index on `created_at` for future date filters.

---

## API contract

### `POST /registrations` (public)

**Request body:** camelCase `BrasaPointsRegistration` minus `createdAt`.

| Status | Body |
|--------|------|
| **201** | `{ "id": "<uuid>", "createdAt": "<iso>" }` |
| **422** | `{ "valid": false, "errors": { "<field>": "<message>" } }` |
| **409** | `{ "message": "<guest-safe duplicate copy>" }` |
| **429** | `{ "message": "Too many registration attempts. Please try again later." }` |

**Logging:** `registration_id`, outcome, error kind only — never full payload.

### `GET /registrations` (JWT)

**Auth:** `Depends(get_current_user)` — any logged-in backoffice user (D21).

**Response:** `200` — `{ "registrations": BrasaPointsRegistration[] }` ordered by `createdAt` desc.

**Filters (v1):** Optional `country` query param (snake_case on API if added); dashboard country filter may remain client-side initially.

---

## Event catalog (`website_public`) — D12

Extend `docs/telemetry/event-schemas.json` only — **additive**; do not rename context-30 events.

All events: `domain: "website_public"`, `schemaVersion: 2`, `processing: "batch"`, `containsPii: false`.

### `registration_started`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes — `/register` |
| `language` | `en` \| `es` | yes |

**Trigger:** `/register` page mount (once per session via `useRef` Strict Mode guard).

### `registration_submitted`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `field_count` | integer ≥ 1 | yes — count of non-empty fields, not names |

**Trigger:** After successful POST (201).

### `registration_failed`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `failure_kind` | enum | yes — `client_validation`, `server_validation`, `duplicate`, `rate_limited`, `network_error`, `unknown` |
| `field_error_count` | integer ≥ 0 | yes |

**Trigger:** Client validation fail, API 422/409/429, or network error.

### Update existing event (D9, D24, D25)

**`brasa_points_cta_clicked`:** `cta_target: "/register"`; `section_id`: `"brasa-points"` or `"hero"`.

Update `data/eval/website-telemetry-contracts.json` and pytest fixtures in the **same PR** as instrumentation.

---

## Instrumentation map

| File | Event(s) | Trigger |
|------|----------|---------|
| `uis/website/app/register/**` | `registration_started`, `registration_submitted`, `registration_failed` | mount / POST outcome |
| `uis/website/components/home/BrasaPointsSection.tsx` | `brasa_points_cta_clicked` | CTA click — `section_id: "brasa-points"` |
| `uis/website/components/home/HeroSection.tsx` | `brasa_points_cta_clicked` | CTA click — `section_id: "hero"` |

**Do not instrument:** `services/api/customer_chat/**`, pickup checkout fields with registration events.

---

## Validation parity harness (D19)

**Fixture:** `data/eval/brasa-points-validation-cases.json`

Cases (minimum): happy path, multi-field invalid, under-18 DOB, bad phone, invalid city, missing terms, invalid favorite location.

| Layer | Location | Gate |
|-------|----------|------|
| **Python** | `services/api/tests/test_registrations_validators.py` (or section in post tests) | Expected errors match fixture |
| **TypeScript** | `uis/website/tests/brasa-points-validation-parity.test.ts` | Same |
| **Rule** | Any validation message/rule change updates **fixture + both validators + both tests** in one PR |

---

## Phases

| Phase | Status | Deliverable | Decisions |
|-------|--------|-------------|-----------|
| **P31-0** | ✅ | Prerequisite gate + D1–D31 locked | All |
| **P31-1** | ✅ | SQLModel + ensure_schema + POST/GET API + validators + rate limit + pytest | D2, D4–D7, D14–D15, D17–D21, D23, D29–D31 |
| **P31-2** | ✅ | Backoffice proxy + `registrations-api.ts` + live `getRegistrations()` + reference date default | D3, D8 (backoffice), D11, D21, D28 |
| **P31-3** | ✅ | `/register` page EN/ES + client validation + POST | D1, D5, D8 (website), D10, D13, D16, D27 |
| **P31-4** | ✅ | CTAs, redirect stub, M1 QA doc | D9, D26 |
| **P31-5** | ✅ | Telemetry schema + instrumentation + contract tests | D12, D24, D25 |
| **P31-6** | ✅ | Manual QA + README demo | D15 |

### P31-1 — API write path

- Create `services/api/registrations/` module
- Register router in `main.py` without global `_protected`
- Lifespan: `ensure_registrations_schema(session)` + `import registrations.models  # noqa: F401`
- Port validation from `src/utils/validations.ts` to `validators.py`
- Tests: `test_registrations_post.py`, validation parity tests

### P31-2 — API read + backoffice

- `GET /registrations` with route-level JWT
- Add `/api/registrations/:path*` to both Next configs
- Replace `getRegistrations()` body with `authorizedFetch("/api/registrations")`
- Fix `normalizeReferenceDate()` default to today (D28)
- Tests: `test_registrations_get.py`

### P31-3 — Website `/register` ✅

- `uis/website/app/register/page.tsx` + `components/register/{RegisterPage,RegisterForm}.tsx`
- `uis/website/lib/register-content.ts` (EN/ES copy, D10 order notice, D13 thank-you without fake email)
- `uis/website/lib/registrations.ts` (POST client → `/api/registrations`)
- `uis/website/lib/brasa-points-form.ts` (re-exports shared `validateBrasaPointsRegistration`, city/location helpers from `src/`)
- `uis/website/next.config.mjs` — `/api/registrations/:path*` rewrite + `externalDir` for monorepo `src/` imports
- `uis/website/tsconfig.json` — `@brasaland/shared/*` path alias
- Vitest: `tests/registrations.test.ts` (5), `tests/brasa-points-validation-parity.test.ts` (3 fixture cases)
- Form uses canonical display enums (`Colombia`, `Medellín`, etc.) — not legacy slug values from `validation.js`

### P31-4 — Migration + CTAs ✅

- `HeroSection.tsx` — primary CTA → `/register`; emits `brasa_points_cta_clicked` with `section_id: "hero"`, `cta_target: "/register"` (D9, D24)
- `BrasaPointsSection.tsx` — CTA href + telemetry `cta_target` → `/register`
- `HomePage.tsx` — passes `language` to `HeroSection` for telemetry
- `uis/website/public/application.html` — redirect stub to `/register` (meta refresh + JS + fallback link); `validation.js` frozen (D26)
- `vercel.json` — unchanged (still rewrites `/application.html` to public stub)
- `docs/qa-checklist-milestone-1.md` — CTA and form path expectations updated to `/register`

### P31-5 — Telemetry ✅

- **`docs/telemetry/event-schemas.json`** — added `registration_started`, `registration_submitted`, `registration_failed` to `website_public` domain + batch processing + event definitions (D12)
- **`data/eval/website-telemetry-contracts.json`** — 4 new valid rows (incl. hero CTA + 3 registration events); updated `wt-006` `cta_target` → `/register`; invalid PII row for `registration_submitted` (D25)
- **`uis/website/lib/register-telemetry.ts`** — helpers: `trackRegistrationStarted/Submitted/Failed`, `countNonEmptyRegistrationFields`
- **`RegisterPage.tsx`** — `registration_started` on mount (useRef Strict Mode guard)
- **`RegisterForm.tsx`** — `registration_submitted` on 201; `registration_failed` with `failure_kind` + `field_error_count` on all error paths
- **`services/api/tests/test_telemetry_website_events.py`**, **`test_telemetry.py`** — event list updated (13 website_public events)
- **`services/api/telemetry/analysis.py`** — `WEBSITE_PUBLIC_EVENT_TYPES` extended (counts in `events_by_type`; no dedicated registration funnel per out-of-scope)
- **`uis/website/tests/register-telemetry.test.ts`** — field count helper tests

### P31-6 — QA + demo ✅

- **`docs/qa-checklist-brasa-points-registration.md`** — standalone manual QA (12 steps, SQL verification, telemetry spot-check, automated gates, sign-off)
- **`README.md`** — “Brasa Points registration demo” section (3-terminal setup, demo steps, SQL, automated gates)
- **`uis/website/README.md`** — routes table, dev prerequisites, demo pointer, test commands
- **`services/api/README.md`** — `registrations/` module, endpoint table, Brasa Points registration section with tests
- **`docs/qa-checklist-milestone-1.md`** — cross-link to Context 31 registration QA

**Estimated effort:** ~3.5–5 days with Agent help (P31-3 is the long pole).

**Suggested PR slices:**

1. PR1: P31-1 + P31-2 (API + backoffice data)
2. PR2: P31-3 + P31-4 (website + redirects)
3. PR3: P31-5 + P31-6 (telemetry + QA docs)

---

## File map

| Action | Path |
|--------|------|
| **Create** | `memory-bank/historical-reference/context-31-brasa-points-registration.md` (this file) |
| **Create** | `services/api/registrations/{models,schemas,validators,repository,routes,rate_limit}.py` |
| **Create** | `services/api/tests/test_registrations_post.py`, `test_registrations_get.py` |
| **Create** | `data/eval/brasa-points-validation-cases.json` |
| **Create** | `uis/website/app/register/page.tsx`, `uis/website/components/register/*` ✅ |
| **Create** | `uis/website/lib/register-content.ts`, `uis/website/lib/registrations.ts`, `uis/website/lib/brasa-points-form.ts` ✅ |
| **Create** | `uis/website/tests/registrations.test.ts`, `brasa-points-validation-parity.test.ts` ✅ |
| **Create** | `seeds/registrations.py` (optional, D14) |
| **Edit** | `services/api/main.py`, `services/api/config.py` |
| **Edit** | `uis/website/next.config.mjs` ✅ (registrations rewrite + externalDir), `uis/backoffice/next.config.mjs` ✅ |
| **Edit** | `uis/backoffice/app/registration-analytics/registration-core/data-source.ts` |
| **Edit** | `uis/backoffice/lib/registration-analytics.ts` (reference date default, D28) |
| **Edit** | `uis/website/components/home/BrasaPointsSection.tsx`, `HeroSection.tsx`, `HomePage.tsx` ✅ |
| **Edit** | `uis/website/public/application.html` (redirect stub) ✅ |
| **Create** | `uis/website/lib/register-telemetry.ts` ✅ |
| **Edit** | `docs/telemetry/event-schemas.json`, `data/eval/website-telemetry-contracts.json` ✅ |
| **Create** | `docs/qa-checklist-brasa-points-registration.md` ✅ |
| **Edit** | `README.md`, `uis/website/README.md`, `services/api/README.md` ✅ |
| **Reference** | `src/types/models.ts`, `src/utils/validations.ts`, `src/utils/transformations.ts` |
| **Do not touch** | `services/api/customer_chat/**`, `services/api/agent/**`, `data-processing/.../sample-data.ts` |

---

## Eval / test gates (D15)

### API pytest

```bash
npm run api:test -- services/api/tests/test_registrations_post.py services/api/tests/test_registrations_get.py
npm run api:test -- services/api/tests/test_telemetry_website_events.py services/api/tests/test_telemetry.py
```

| Case | Expect |
|------|--------|
| Happy POST | 201 + row in DB |
| Missing terms | 422 + `acceptsProgramTerms` error |
| Under 18 DOB | 422 + `dateOfBirth` error |
| Duplicate email | 409 |
| Rate limit burst | 429 |
| GET without JWT | 401 |
| GET with JWT | 200 array |

### Website vitest

```bash
cd uis/website && npm run typecheck && npm run test
```

### Regression (must stay green)

- Context-29 customer eval runner (no `customer_chat/` edits)
- Context-30 telemetry contract evals (after additive schema update)
- `tests/validations.test.ts` (root/shared)

---

## Manual QA checklist (P31-6)

1. [ ] Home → Brasa Points CTA → `/register`; telemetry `brasa_points_cta_clicked` with `cta_target=/register`
2. [ ] Hero CTA → `/register`; telemetry with `section_id=hero`
3. [ ] `/application.html` → lands on `/register`
4. [ ] ES/EN toggle on register page; validation messages localized
5. [ ] Invalid submit → inline errors; `registration_failed` + `failure_kind=client_validation`
6. [ ] Valid submit → thank-you; row in Postgres; `registration_submitted`
7. [ ] Duplicate email → guest-safe 409; `failure_kind=duplicate`
8. [ ] Rapid resubmit → 429; `failure_kind=rate_limited`
9. [ ] Backoffice login → Registration Analytics shows new row in totals
10. [ ] Default reference date shows ages as of today (D28)
11. [ ] Pickup flow + customer chat still work
12. [ ] `/website-analytics` unchanged; separate from registration dashboard

**SQL verification:**

```sql
SELECT id, email, country, city, created_at
FROM brasa_points_registrations
ORDER BY created_at DESC
LIMIT 10;
```

**Demo script (README):**

1. Start API + website + backoffice with `DATABASE_URL` set
2. Public site → Brasa Points CTA → complete `/register`
3. Verify SQL row
4. Backoffice → Registration Analytics → totals match

---

## Configuration

| Variable | Usage |
|----------|--------|
| `DATABASE_URL` | Required for persistence |
| `WEBSITE_API_PROXY_TARGET` / `BACKOFFICE_API_PROXY_TARGET` | FastAPI origin for rewrites |
| `REGISTRATIONS_RATE_LIMIT_IP_PER_MIN` | Default **10** (D30) |

---

## Do not reopen boundaries

### vs context-1 (Milestone 1)

| Topic | context-1 | context-31 |
|-------|-----------|------------|
| Form fields | Defines required fields | **Implements** persistence; do not drop fields |
| Static HTML | Was the deliverable | **Deprecated** after `/register`; redirect only |
| Simulated success | Expected without backend | **Replaced** by real POST + thank-you |
| “Online ordering coming soon” | Original copy | **Updated** per context-29 D17 on register page only |

### vs context-29 (website chatbot)

| Topic | Rule |
|-------|------|
| D17 ordering story | Align register page copy; **do not** change chat graph |
| D18 alcohol points | No code change; KB already correct |
| Customer API | No new chat endpoints |
| Eval rows | Must stay green without harness edits |

### vs context-30 (website telemetry)

| Topic | Rule |
|-------|------|
| Dashboard separation | Registration analytics ≠ website telemetry dashboard |
| Event domain | Add 3 events + update `cta_target` only |
| PII | Same guest-safe rules as context-30 |
| Locked D1–D16 | Do not reopen; `cta_target` string superseded by context-31 |

### vs context-7/8 (staff auth)

| Topic | Rule |
|-------|------|
| `POST /auth/register` | Staff signup only — not Brasa Points |
| `/register` on backoffice | Staff UI — not guest loyalty form |

---

## Risks and conflict prevention

| Path | Rule |
|------|------|
| `POST /auth/register` | Staff auth only |
| `services/api/customer_chat/**` | No changes for registration work |
| `GET /telemetry/report/website` | Do not add registration KPIs |
| `/registration-analytics` vs `/website-analytics` | Stay separate |
| `City` / location drift | Accepted in v1 (D16); pickup uses `location_id`, registration uses string favorite location |
| Agent memory | Registration payloads must not enter memory proposals |
| Duplicate `SAMPLE_REGISTRATIONS` | Only registration-analytics data-source goes live (D22) |

---

## Stretch (not in v1)

- Welcome email via existing auth email infrastructure
- `favorite_location_id` aligned with pickup `location_id`
- Expand `City` type to all cities in `restaurant-locations.ts`
- Playwright E2E registration flow
- GET pagination when row count exceeds ~10k

---

## Agent maintenance prompt (implementation)

```
Implement context-31-brasa-points-registration.md phases P31-1…P31-6 on branch brasa-points-registration.
P31-0 (decisions D1–D31) is complete.

Mirror context-22 proxies and context-30 telemetry patterns.
POST /registrations is public+rate-limited; GET /registrations is JWT-only (route-level, not router mount).
Do NOT touch customer_chat/ or agent/. Keep /registration-analytics separate from /website-analytics.

Verify: registrations pytest + validation parity fixture + telemetry contract tests + website vitest + manual QA checklist.
```

---

_Brasaland Digital — Internal document for 4Geeks Academy AI Engineering Track_
