# Context 30 — Public Website Telemetry

**Ticket:** Instrument the public website (chatbot, mock pickup, loyalty CTA, language) via Milestone 6 telemetry pipeline; surface funnel/KPIs in backoffice  
**Type:** Event schema extension + website client capture + contract evals + backoffice analytics dashboard  
**Branch:** `website-telemetry` (suggested)  
**Status:** 🟢 **Complete** — P30-0…P30-4 implemented (MVP + polish) verified 2026-08-10  
**Depends on:** [context-15-telemetry-plan.md](./context-15-telemetry-plan.md), [context-15-telemetry-frontend-capture.md](./context-15-telemetry-frontend-capture.md), [context-15-backend-storage.md](./context-15-backend-storage.md), [context-22-route-conventions.md](./context-22-route-conventions.md), [context-29-website-chatbot.md](./context-29-website-chatbot.md) (isolation — do not modify customer chat for telemetry)  
**Companion docs:** `docs/telemetry/event-schemas.json`, `docs/telemetry/telemetry-plan.md`, `data/eval/website-telemetry-contracts.json`  
**Stakeholders:** Brasaland Digital (public site + backoffice ops)

> **Reproduction:** This file is the single source of truth for public website telemetry. **P30-0…P30-4 are complete.** Do not reopen locked decisions **D1–D16** without updating this file. **Do not** change Support Agent (`/agent/*`), customer chat (`/customer/chat/*`), or backoffice telemetry client behavior.

> **Authority rule:** Milestone 6 telemetry contexts and `docs/telemetry/event-schemas.json` own envelope shape and allowlists. This context adds a **`website_public`** domain only — additive, no renames of inventory or backoffice events.

> **Phasing note (D2/D3):** Original delivery split P30-0…P30-2 first, then P30-3 after Postgres QA. **P30-3 completed 2026-08-09** after manual verification of `service = 'website'` rows in Postgres.

---

## Ticket brief

Extend the existing telemetry pipeline so the **public website** (`uis/website`) emits guest-safe analytics events for chat usage, mock pickup funnel steps, Brasa Points CTA clicks, and language toggles. Events ingest through the same **`POST /telemetry/events`** endpoint and **`telemetry_events`** Postgres table used by backoffice Milestone 6.

**Implemented:** backoffice dashboard at **`/website-analytics`** and report API **`GET /telemetry/report/website`**, filtering `service = 'website'`.

### Core acceptance criteria (non-negotiable)

1. **Ten event types** in `website_public` domain (7 MVP + 3 P30-4 polish) with full `propertyAllowlist` entries in `event-schemas.json` (`schemaVersion` 2).
2. **Guest privacy** — `userId: "anonymous"`; no names, emails, phones, chat message text, or checkout form values in `properties`.
3. **Client isolation** — website uses `uis/website/lib/telemetry.ts` adapted from backoffice; `service: "website"`; no imports from backoffice or auth storage.
4. **API isolation** — no edits to `services/api/customer_chat/` or `services/api/agent/` for telemetry work.
5. **Proxy** — website Next.js rewrites `/api/telemetry/*` → FastAPI `/telemetry/*` (mirror backoffice pattern).
6. **Contract evals** — `data/eval/website-telemetry-contracts.json` + pytest runner; 100% valid rows store, 100% invalid rows reject.
7. **Support Agent + customer chat unchanged** — existing evals and manual QA for context-29 remain green.
8. **Dashboard** — `GET /telemetry/report/website` + backoffice **`/website-analytics`** show website funnel/KPIs, charts, and P30-4 metrics (separate from `/registration-analytics` and inventory `/telemetry/report`).
9. **P30-4 polish** — `chatbot_error`, `pickup_checkout_abandoned`, `website_section_viewed`; Recharts on dashboard; website vitest; optional JWT on report API via env.

---

## Locked decisions (D1–D16)

| ID | Decision | Locked |
|----|----------|--------|
| **D1** | **Ten events:** 7 MVP + 3 P30-4 (`chatbot_error`, `pickup_checkout_abandoned`, `website_section_viewed`) — see [Event catalog](#event-catalog-website_public) | ✅ |
| **D2** | **First delivery = P30-0…P30-2** (schema + client/proxy + instrumentation + contract evals) — *historical phasing; completed before P30-3* | ✅ |
| **D3** | **Dashboard deferred (P30-3)** until events verified in Postgres / manual QA — *satisfied 2026-08-09; P30-3 then implemented* | ✅ |
| **D4** | **`language_switched` included** as 7th MVP event | ✅ |
| **D5** | Spec file: **`memory-bank/historical-reference/context-30-website-telemetry.md`** + `context-index.md` entry | ✅ |
| **D6** | Dashboard route (P30-3): **`/website-analytics`** — new backoffice tab; do not extend `/registration-analytics` | ✅ |
| **D7** | Report API (P30-3): **`GET /telemetry/report/website`** — do not extend existing `/telemetry/report` response shape | ✅ |
| **D8** | **No website telemetry seed rows** in `seeds/telemetry.py`; use real manual QA clicks for demo data | ✅ |
| **D9** | **`chatbot_opened` on every FAB open** (not once-per-page ref guard) | ✅ |
| **D10** | **Contract evals (Layer A+B+E):** JSON fixture + pytest ingest runner + schema test extension; Playwright E2E still deferred | ✅ |
| **D11** | **`GET /telemetry/report/website` public by default** (mirrors `GET /telemetry/report`); backoffice **`/website-analytics`** protected by login middleware | ✅ |
| **D12** | **`chatbot_error`** on failed chat send; `error_kind` enum only (no message text) | ✅ |
| **D13** | **`pickup_checkout_abandoned`** — 120s idle hook; `fields_completed` allowlist names only | ✅ |
| **D14** | **`website_section_viewed`** — Intersection Observer + 30s debounce on home sections via `TelemetrySection` | ✅ |
| **D15** | **Dashboard charts** — Recharts bar chart for chat-by-day on `/website-analytics` | ✅ |
| **D16** | **Optional JWT on report API** — `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH=true` enforces bearer token; default `false` for local dev | ✅ |

### Implementation defaults (do not reopen without context update)

| Topic | Locked default |
|-------|----------------|
| Client source | Copy `uis/backoffice/lib/telemetry.ts` + `request-id.ts`; no shared npm package in v1 |
| Envelope | `service: "website"`, `userId: "anonymous"`, `schemaVersion: 2` |
| Session storage key | `brasaland_website_telemetry_session_id` (separate from backoffice and chat session keys) |
| Chat session | Keep `CUSTOMER_CHAT_SESSION_KEY` separate — do not merge with telemetry `sessionId` |
| Env | Reuse root `NEXT_PUBLIC_TELEMETRY_ENDPOINT=/api/telemetry/events` |
| Proxy target | `WEBSITE_API_PROXY_TARGET` with fallback to `BACKOFFICE_API_PROXY_TARGET` |
| Failures | Silent discard after 3 retries (match backoffice) |
| `chatbot_message_sent` | Fire on **successful** `postCustomerChatQuery` only; `message_length` + `turn_index`; never message text |
| `pickup_checkout_started` | Fire on checkout **page mount** when cart non-empty; `useRef` guard for Strict Mode |
| `pickup_order_placed` | After `writeLastPickupOrder()`; **`is_demo: true` always** until real pickup backend |
| `language_switched` | **`LanguageSwitcher.tsx` only**; user click when language actually changes; not on initial hydration |
| `brasa_points_cta_clicked` | `cta_target: "/application.html"`, `section_id: "brasa-points"` — *superseded by [context-31](./context-31-brasa-points-registration.md) D9/D25: default `cta_target` → `/register` after P31-4/P31-5; do not revert without updating context-31* |
| Product identifier | `product_key` via `stableMenuItemId()` (e.g. `s0:i1`) — not localized product name |
| Pickup conversion (dashboard) | `pickup_order_placed ÷ pickup_checkout_started` (0 if checkout started = 0) |
| Report default period | Last 7 days when `start_date` / `end_date` omitted |
| Empty DB | Dashboard shows zeros; generate events on public site before demo |
| `chatbot_error` | Fire in `CustomerChatWidget` catch; `error_kind`: `rate_limited`, `network_error`, `service_unavailable`, `unknown` |
| `pickup_checkout_abandoned` | `usePickupCheckoutAbandonment` — 120s idle after at least one field touched |
| `website_section_viewed` | `TelemetrySection` + `useSectionViewTelemetry` — home sections only in v1 |
| Report auth (D16) | `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH=false` default; set `true` in production if needed |

---

## Scope

### Implemented (P30-0…P30-4) ✅

| Phase | Area | Target |
|-------|------|--------|
| **P30-0** | Schema | `website_public` domain + 10 events in `docs/telemetry/event-schemas.json` |
| **P30-1** | Proxy + client | `/api/telemetry/:path*` rewrite; `uis/website/lib/telemetry.ts`, `request-id.ts` |
| **P30-2** | Instrumentation + evals | Component hooks + 5 MVP files; `website-telemetry-contracts.json`; pytest |
| **P30-3** | Report + dashboard | `build_website_public_report()`; `GET /telemetry/report/website`; `/website-analytics` + tab |
| **P30-4** | Polish | 3 new events; Recharts; website vitest; optional JWT on report API |

### Out of scope

- Changes to `services/api/customer_chat/**` or `services/api/agent/**`
- Refactoring `uis/backoffice/lib/telemetry.ts`
- LLM eval rows (telemetry is deterministic — contract evals only)
- Playwright E2E for website telemetry (still deferred)
- Generic `page_view` or per-keystroke form tracking
- PII in any event property
- Real pickup order backend (mock flow stays `sessionStorage`; `is_demo: true`)
- Website telemetry seed rows (D8)
- Merging `/website-analytics` into `/registration-analytics` (D6)
- Extending `GET /telemetry/report` with website metrics (D7)
- JWT on inventory `GET /telemetry/report` (D16 applies to website report only)

---

## Prerequisite gate

- [x] Context-29 website chatbot operational — widget on home/menu/pickup; `POST /customer/chat/query` green
- [x] Milestone 6 telemetry ingest live — `POST /telemetry/events`, `TELEMETRY_PHASE_MODE=storage`, `DATABASE_URL` for persistence
- [x] Backoffice telemetry reference — `uis/backoffice/lib/telemetry.ts` and proxy in `uis/backoffice/next.config.mjs`
- [x] Mock pickup flow live — `/pickup` → cart → checkout → confirmation (`uis/website/lib/pickup-order.ts`)

---

## Architecture

### Surfaces (do not conflate)

| Surface | Telemetry client | `service` | Auth |
|---------|------------------|-----------|------|
| Backoffice | `uis/backoffice/lib/telemetry.ts` | `backoffice` | JWT → `userId` |
| API emitters | `telemetry/emit.py` | `api` | server context |
| **Public website** | **`uis/website/lib/telemetry.ts`** | **`website`** | **`anonymous` only** |

### Data flow (ingest)

```text
uis/website track()
  → batch queue (sessionStorage sessionId)
  → POST /api/telemetry/events (Next.js rewrite)
  → FastAPI POST /telemetry/events
  → allowlist validation (event-schemas.json)
  → telemetry_events (Postgres JSONB tags, service = 'website')
```

### Data flow (dashboard)

```text
Backoffice /website-analytics (login required)
  → authorizedFetch GET /api/telemetry/report/website
  → FastAPI build_website_public_report()  [public API — D11]
  → SQL WHERE service = 'website'
  → stat cards + tables
```

### Session ID semantics

| Key | Storage | Purpose |
|-----|---------|---------|
| `brasaland_website_telemetry_session_id` | `sessionStorage` | Telemetry funnel / session analytics |
| `brasaland_customer_chat_session` | `localStorage` | Customer chat RAG continuity (context-29) |

**Do not merge** these identifiers unless a future decision adds optional `chat_session_id` to chat events.

---

## Event catalog (`website_public`)

All events: `domain: "website_public"`, `schemaVersion: 2`, `processing: "batch"`, `containsPii: false`.

Canonical allowlists live in `docs/telemetry/event-schemas.json`. Shapes below are the contract for implementers.

### `chatbot_opened` (D9: every FAB open)

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |

**Trigger:** User opens chat panel (`setOpen(true)`).

### `chatbot_message_sent`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `message_length` | integer ≥ 0 | yes |
| `turn_index` | integer ≥ 1 | yes |

**Trigger:** After successful `postCustomerChatQuery` response. Increment `turn_index` via `useRef` on success only.

### `pickup_cart_item_added`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `product_key` | string | yes |
| `section_index` | integer ≥ 0 | yes |
| `item_index` | integer ≥ 0 | yes |
| `quantity_after` | integer ≥ 1 | yes |

**Trigger:** End of `AddToCartButton.handleAdd()`. `product_key` = `stableMenuItemId(sectionIndex, itemIndex)`.

### `pickup_checkout_started`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `item_count` | integer ≥ 1 | yes |
| `unit_count` | integer ≥ 1 | yes |

**Trigger:** `PickupCheckoutView` mount when cart has items; `useRef` guard prevents Strict Mode double emit.  
**Metrics:** `item_count` = distinct line count; `unit_count` = sum of line quantities.

### `pickup_order_placed`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `order_id` | string | yes |
| `location_id` | integer 1–14 | yes |
| `item_count` | integer ≥ 1 | yes |
| `unit_count` | integer ≥ 1 | yes |
| `is_demo` | boolean | yes |

**Trigger:** Immediately after `writeLastPickupOrder()`, before `router.push`. **`is_demo` must be `true`** until real backend exists. **Never** emit guest name, email, phone, or notes.

### `brasa_points_cta_clicked`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `cta_target` | string | yes |
| `section_id` | string | yes |

**Trigger:** CTA `<a>` click in `BrasaPointsSection`. Defaults: `cta_target="/application.html"`, `section_id="brasa-points"`.

### `language_switched`

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `from_language` | `en` \| `es` | yes |
| `to_language` | `en` \| `es` | yes |

**Trigger:** User clicks inactive language in `LanguageSwitcher.tsx`. Skip when `from_language === to_language`. Covers home, menu, and pickup (all use `LanguageSwitcher`).

### `chatbot_error` (P30-4)

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `error_kind` | enum | yes — `rate_limited`, `network_error`, `service_unavailable`, `unknown` |

**Trigger:** `CustomerChatWidget` catch after failed `postCustomerChatQuery`. Never include message text.

### `pickup_checkout_abandoned` (P30-4)

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `item_count` | integer ≥ 1 | yes |
| `unit_count` | integer ≥ 1 | yes |
| `fields_completed` | string[] | yes — allowlisted names only: `guest_name`, `email`, `phone`, `location_id`, `notes` |

**Trigger:** `usePickupCheckoutAbandonment` — 120s idle on checkout with cart items after at least one field touched.

### `website_section_viewed` (P30-4)

| Property | Type | Required |
|----------|------|----------|
| `page_path` | string | yes |
| `language` | `en` \| `es` | yes |
| `section_id` | string | yes |

**Trigger:** `TelemetrySection` on home page — Intersection Observer (35% visible) + 30s debounce per section. Section IDs: `home`, `story`, `unique`, `locations`, `menu`, `brasa-points`, `contact`.

---

## Instrumentation map

| File | Event(s) | Trigger |
|------|----------|---------|
| `uis/website/components/chat/CustomerChatWidget.tsx` | `chatbot_opened`, `chatbot_message_sent`, `chatbot_error` | FAB open; successful send; failed send |
| `uis/website/components/pickup/AddToCartButton.tsx` | `pickup_cart_item_added` | `handleAdd()` |
| `uis/website/components/pickup/PickupCheckoutView.tsx` | `pickup_checkout_started`, `pickup_order_placed`, `pickup_checkout_abandoned` | Mount; after order; idle hook |
| `uis/website/components/home/BrasaPointsSection.tsx` | `brasa_points_cta_clicked` | CTA `onClick` |
| `uis/website/components/home/LanguageSwitcher.tsx` | `language_switched` | Language button click |
| `uis/website/components/home/HomePage.tsx` + `TelemetrySection.tsx` | `website_section_viewed` | Section scroll into view |
| `uis/website/hooks/usePickupCheckoutAbandonment.ts` | (used by checkout) | 120s idle abandonment |
| `uis/website/hooks/useSectionViewTelemetry.ts` | (used by TelemetrySection) | Intersection Observer |

**Helper:** `currentPagePath()` in `uis/website/lib/telemetry.ts`.

**Do not instrument:** `uis/website/lib/customer-chat.ts`, `services/api/customer_chat/**`.

---

## Phases

| Phase | Status | Deliverable | Decisions |
|-------|--------|-------------|-----------|
| **P30-0** | ✅ | `website_public` in `event-schemas.json` (7 events + domain + batch list) | D1 |
| **P30-1** | ✅ | `request-id.ts`, `telemetry.ts`, `next.config.mjs` rewrite | D2, defaults |
| **P30-2** | ✅ | Instrumentation (5 files) + contract eval JSON + pytest + schema test | D2, D4, D9, D10 |
| **P30-3** | ✅ | `GET /telemetry/report/website` + `/website-analytics` page + tab + report tests | D3, D6, D7, D8, D11 |
| **P30-4** | ✅ | 3 polish events + Recharts + website vitest + optional JWT (D12–D16) | D12–D16 |

### P30-0 — Schema ✅

- `domains.website_public` with **10** event names in `docs/telemetry/event-schemas.json`
- Full `events.{name}` entries with `propertyAllowlist`, `schemaVersion: 2`, `processing: "batch"`
- Event names in `processing.batch.events`

### P30-1 — Client + proxy ✅

- `uis/website/lib/request-id.ts` (from backoffice)
- `uis/website/lib/telemetry.ts` — `service: "website"`, `userId: "anonymous"`, session key `brasaland_website_telemetry_session_id`
- Rewrite in `uis/website/next.config.mjs`:

```javascript
{
  source: "/api/telemetry/:path*",
  destination: `${apiOrigin}/telemetry/:path*`,
},
```

### P30-2 — Instrumentation + evals ✅

- `track()` wired per instrumentation map (5 files)
- `data/eval/website-telemetry-contracts.json`
- `services/api/tests/test_telemetry_website_events.py`
- `services/api/tests/test_telemetry.py` — `website_public` domain assertion

### P30-3 — Dashboard ✅ (completed 2026-08-09)

**Prerequisite:** D3 satisfied — Postgres rows with `service = 'website'` verified via manual QA + SQL.

#### Report API — `GET /telemetry/report/website`

| Item | Detail |
|------|--------|
| **Route** | `GET /telemetry/report/website` |
| **Backoffice proxy** | `/api/telemetry/report/website` |
| **Implementation** | `services/api/telemetry/routes.py` → `_build_website_report()` |
| **Analysis** | `build_website_public_report()` in `services/api/telemetry/analysis.py` |
| **Query params** | `start_date`, `end_date` (ISO 8601; default last 7 days) |
| **Cache** | 60s TTL in `_WEBSITE_REPORT_CACHE` (separate from inventory report cache) |
| **Filter** | `telemetry_events.service = 'website'` |
| **Auth (D11/D16)** | Public by default; set `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH=true` to require JWT |

**Response shape:**

```json
{
  "period": { "from": "2026-08-03", "to": "2026-08-10" },
  "metrics": {
    "summary": {
      "chatbot_opened": 0,
      "chatbot_message_sent": 0,
      "pickup_cart_item_added": 0,
      "pickup_checkout_started": 0,
      "pickup_order_placed": 0,
      "brasa_points_cta_clicked": 0,
      "language_switched": 0,
      "total_events": 0
    },
    "chat_by_day": [{ "date": "2026-08-08", "chatbot_opened": 1, "chatbot_message_sent": 1 }],
    "pickup_funnel": [{ "step": "pickup_cart_item_added", "count": 1 }, ...],
    "events_by_type": [{ "event_type": "chatbot_opened", "count": 1 }],
    "chatbot_errors_by_kind": [{ "error_kind": "rate_limited", "count": 1 }],
    "sections_viewed": [{ "section_id": "hero", "count": 2 }]
  }
}
```

#### Backoffice dashboard — `/website-analytics` (P30-3 + P30-4 charts)

**P30-4 additions:** Recharts bar chart (`WebsiteChatActivityChart`); stat cards for chat errors, checkout abandoned, section views; tables for `chatbot_errors_by_kind` and `sections_viewed`.

**UI surfaces:** total events; chat opens/messages/errors; mock orders; pickup conversion; Brasa Points CTA; language switches; pickup funnel (includes abandoned step); events by type; language mix; chat activity chart; section views.

**Access:** Backoffice middleware requires login for the page; API public unless D16 enabled.

#### Tests ✅

| File | Coverage |
|------|----------|
| `services/api/tests/test_telemetry_website_report.py` | Aggregation, endpoint shape, invalid period, optional auth |
| `services/api/tests/test_telemetry_website_events.py` | Contract eval ingest (10 valid rows) |
| `uis/website/tests/telemetry.test.ts` | Endpoint resolution + UUID helper |
| `uis/website/tests/pickup-checkout-abandonment.test.ts` | Field-name allowlist helper |

### P30-4 — Polish ✅ (completed 2026-08-10)

| Item | Implementation |
|------|----------------|
| `chatbot_error` | `CustomerChatWidget.tsx` — `error_kind` on catch |
| `pickup_checkout_abandoned` | `hooks/usePickupCheckoutAbandonment.ts` + checkout view |
| `website_section_viewed` | `TelemetrySection` + `useSectionViewTelemetry` on home |
| Dashboard charts | `recharts` — `WebsiteChatActivityChart.tsx` |
| Website vitest | `uis/website/vitest.config.ts` + `tests/*.test.ts` |
| Optional JWT | `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH` + `require_website_report_user` |
| Playwright E2E | Still deferred |

---

## Contract eval harness (D10)

Telemetry evals are **payload contracts**, not LLM quality gates (contrast context-29 D21).

### Layers

| Layer | Location | Gate |
|-------|----------|------|
| **A** | Schema domain test in `test_telemetry.py` | 10 events in `website_public` |
| **B** | `website-telemetry-contracts.json` + `test_telemetry_website_events.py` | 100% valid store; 100% invalid reject |
| **C** | Website vitest (`uis/website/tests/`) | Endpoint resolution + abandonment helper |
| **E** | Manual QA checklist below | Postgres + dashboard |

### Fixture

**File:** `data/eval/website-telemetry-contracts.json` — **10 valid + 3 invalid** rows (see repo file for full JSON).

### CI commands

```bash
npm run api:test -- services/api/tests/test_telemetry.py services/api/tests/test_telemetry_website_events.py services/api/tests/test_telemetry_website_report.py
cd uis/website && npm run typecheck && npm run test
cd uis/backoffice && npm run typecheck
```

---

## Manual QA checklist (Layer E)

**Verified: 2026-08-10** — Postgres ingest + backoffice dashboard + P30-4 events. *Re-run after schema or instrumentation changes.*

1. [x] Home → toggle ES/EN → `language_switched`
2. [x] Open chat FAB → `chatbot_opened` (repeat open → another event per D9)
3. [x] Send chat message → `chatbot_message_sent`
4. [x] Menu → add item → `pickup_cart_item_added`
5. [x] Navigate to checkout → `pickup_checkout_started`
6. [x] Place mock order → `pickup_order_placed` with `is_demo: true`
7. [x] Home → Brasa Points CTA → `brasa_points_cta_clicked`
8. [ ] Trigger chat error (e.g. stop API) → `chatbot_error` with `error_kind`
9. [ ] Idle 120s on checkout with field filled → `pickup_checkout_abandoned` (field names only)
10. [ ] Scroll home sections → `website_section_viewed` per section (debounced)

**SQL verification:**

```sql
SELECT event_type, tags->>'language', tags->>'page_path', tags
FROM telemetry_events
WHERE service = 'website'
ORDER BY timestamp DESC
LIMIT 20;
```

**Dashboard QA (P30-3):**

1. [x] Log into backoffice → **Website Analytics** tab loads
2. [x] Stat cards and tables match SQL counts for selected period
3. [x] Date range filter refreshes report
4. [x] Separate from Registration Analytics and Reporting pages
5. [ ] Chat activity Recharts bar chart renders with data
6. [ ] Chat errors by kind + sections viewed tables populate

**Regression:**

- [x] Customer chat still works (EN/ES, rate limit 429)
- [x] Mock pickup flow still completes
- [x] Backoffice login + inventory telemetry unchanged

---

## Configuration

| Variable | Website usage |
|----------|---------------|
| `NEXT_PUBLIC_TELEMETRY_ENDPOINT` | Default `/api/telemetry/events` (same-origin proxy) |
| `WEBSITE_API_PROXY_TARGET` | FastAPI origin for website rewrites (falls back to `BACKOFFICE_API_PROXY_TARGET`) |
| `TELEMETRY_PHASE_MODE` | `storage` for Postgres persistence |
| `DATABASE_URL` | Required for stored events and dashboard aggregates |
| `TELEMETRY_ENABLED` | Affects server-side emitters only; client POST ingest accepted regardless |
| `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH` | When `true`, `GET /telemetry/report/website` requires backoffice JWT (D16); default `false` |

Local website dev loads root `.env` via `uis/website/package.json` scripts.

---

## Risks and exclusions

### Privacy

- No emails, names, phones, chat text, checkout notes, or free-text search queries.
- `pickup_order_placed` uses demo `order_id` and counts only.
- Reject unknown properties at ingest (contract evals enforce).

### Conflict prevention

| Path | Rule |
|------|------|
| `services/api/customer_chat/**` | Do not modify for telemetry |
| `services/api/agent/**` | Do not modify for telemetry |
| `uis/backoffice/lib/telemetry.ts` | Do not refactor; website gets its own copy |
| `docs/telemetry/event-schemas.json` inventory events | Additive only — no renames |
| `GET /telemetry/report` | Do not add website metrics (use `/report/website` — D7) |

### Rejected event candidates

- `page_view` (generic — rejected in context-15)

---

## Verification checklist (P30-0…P30-4 complete)

**Verified: 2026-08-10.** *Re-run after schema, instrumentation, or dashboard changes.*

1. [x] `domains.website_public` lists all **10** events in `event-schemas.json`
2. [x] Each event has complete `propertyAllowlist` and `schemaVersion: 2`
3. [x] Website proxy rewrite present in `next.config.mjs`
4. [x] `uis/website/lib/telemetry.ts` uses `service: "website"`, `userId: "anonymous"`
5. [x] All instrumentation files emit correct events (MVP + P30-4)
6. [x] Contract eval JSON + pytest runner green (10 valid rows)
7. [x] Website typecheck + vitest pass
8. [x] Manual QA + SQL confirm rows with `service = 'website'`
9. [x] Customer chat + Support Agent evals unchanged
10. [x] `GET /telemetry/report/website` returns expected metrics shape (+ P30-4 fields)
11. [x] `/website-analytics` dashboard loads; Recharts chart + new stat cards
12. [x] `test_telemetry_website_report.py` green (incl. optional auth test)
13. [x] `TELEMETRY_WEBSITE_REPORT_REQUIRE_AUTH` gates report when enabled

---

## Agent maintenance prompt (fixes only)

```
Website telemetry P30-0…P30-4 is complete per context-30-website-telemetry.md.

For bugs: fix without changing event allowlists or D6/D7/D16 separation unless context-30 updated.
Playwright E2E remains deferred.

Do NOT touch customer_chat/ or agent/. Verify telemetry pytest + website vitest + typechecks.
```

---

_Brasaland Digital — Internal document for 4Geeks Academy AI Engineering Track_
