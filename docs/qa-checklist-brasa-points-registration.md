# QA Checklist — Brasa Points Registration (Context 31)

**Spec:** [context-31-brasa-points-registration.md](../memory-bank/historical-reference/context-31-brasa-points-registration.md)  
**Milestone 1 baseline:** [qa-checklist-milestone-1.md](./qa-checklist-milestone-1.md) (landing structure; registration now lives at `/register`)

## Submission info

| Field | Value |
| ----- | ----- |
| Project URL | |
| Date | |
| Reviewer | |
| Branch | `brasa-points-registration` |

## Prerequisites

- [ ] Root `.env` configured with `DATABASE_URL` (Postgres)
- [ ] FastAPI running: `npm run api:dev` → http://127.0.0.1:8000
- [ ] Public website: `cd uis/website && npm run dev` → http://localhost:3001  
      *(Docker Compose instead: website http://localhost:3000)*
- [ ] Backoffice: `cd uis/backoffice && npm run dev` → http://localhost:3000  
      *(Docker Compose instead: backoffice http://localhost:3001)*
- [ ] Schema bootstrapped on API startup (`ensure_registrations_schema()`)

Optional for telemetry checks: browser DevTools → Network → filter `telemetry/events`.

---

## Automated test gates (run before manual QA)

### API (registrations + telemetry contracts)

```bash
cd services/api && uv run pytest \
  tests/test_registrations_post.py \
  tests/test_registrations_get.py \
  tests/test_registrations_validators.py \
  tests/test_telemetry_website_events.py -q
```

| Gate | Expect |
| ---- | ------ |
| Happy POST | 201 + `{ id, createdAt }` |
| Missing terms / under-18 | 422 + field errors |
| Duplicate email | 409 guest-safe message |
| Rate limit burst | 429 |
| GET without JWT | 401 |
| GET with JWT | 200 array |
| Website telemetry contracts | 100% valid rows store; invalid rows reject |

### Website (vitest + typecheck)

```bash
cd uis/website && npm run typecheck && npm run test
```

| Gate | Expect |
| ---- | ------ |
| Registration client | POST mock tests pass |
| Validation parity | Fixture cases match shared validator |
| Register telemetry helpers | Field count tests pass |

### Regression (must stay green)

```bash
cd services/api && uv run pytest tests/pipelines/test_customer_guardrails_regression.py -q
```

- [ ] No edits to Support Agent graph or customer chat harness
- [ ] Context-30 telemetry evals still pass after registration events added

---

## Manual QA — guest registration flow

1. [ ] **Home → Brasa Points section CTA** → navigates to `/register`; telemetry `brasa_points_cta_clicked` with `cta_target=/register`, `section_id=brasa-points`
2. [ ] **Hero primary CTA** → `/register`; telemetry `brasa_points_cta_clicked` with `section_id=hero`, `cta_target=/register`
3. [ ] **Legacy URL** `/application.html` → redirects to `/register` (meta refresh / JS / fallback link)
4. [ ] **Language toggle** on `/register` (EN ↔ ES); copy updates; validation error messages remain English (shared validator — expected v1)
5. [ ] **Invalid submit** (e.g. single-word name) → inline field errors + summary banner; telemetry `registration_failed` with `failure_kind=client_validation`, `field_error_count` > 0
6. [ ] **Valid submit** → thank-you panel (no fake email promise); row in Postgres; telemetry `registration_submitted` with `field_count` ≥ 1
7. [ ] **Duplicate email** (same address again) → guest-safe banner; API 409; telemetry `registration_failed` with `failure_kind=duplicate`
8. [ ] **Rate limit** (10+ POST/min from same IP) → 429 banner; telemetry `failure_kind=rate_limited`
9. [ ] **Backoffice** login → `/registration-analytics` → new registration appears in totals / table
10. [ ] **Reference date default** on registration analytics = today UTC (age columns sensible for DOB entered)
11. [ ] **Pickup flow** (`/pickup`, `/menu`) and **customer chat widget** still work on public site
12. [ ] **`/website-analytics`** unchanged; registration metrics stay on `/registration-analytics` only

---

## SQL verification

After a successful guest submit:

```sql
SELECT id, email, country, city, created_at
FROM brasa_points_registrations
ORDER BY created_at DESC
LIMIT 10;
```

- [ ] Latest row email is **lowercased** and trimmed
- [ ] Country/city use display enums aligned with `restaurant-locations.ts` (e.g. `Colombia`, `Tampa`, `Barranquilla`)
- [ ] No duplicate rows for same normalized email

---

## Telemetry spot-check (optional)

On `/register` first load:

- [ ] `registration_started` with `page_path=/register`, `language=en|es`

After outcomes (see steps 5–8 above):

- [ ] `registration_submitted` or `registration_failed` appears in batch to `/api/telemetry/events`

Query stored events (if using Postgres telemetry storage):

```sql
SELECT event_type, tags->>'failure_kind' AS failure_kind, timestamp
FROM telemetry_events
WHERE service = 'website'
  AND event_type LIKE 'registration_%'
ORDER BY timestamp DESC
LIMIT 20;
```

---

## Sign-off

| Area | Pass | Notes |
| ---- | ---- | ----- |
| CTAs + redirect | ☐ | |
| Form validation + submit | ☐ | |
| Postgres persistence | ☐ | |
| Backoffice analytics | ☐ | |
| Telemetry funnel | ☐ | |
| Regression (pickup/chat) | ☐ | |

**Overall:** ☐ Pass · ☐ Fail — blockers:
