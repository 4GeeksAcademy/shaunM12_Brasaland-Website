# Context 29 — Public Website Chatbot (Guest Assistant)

**Ticket:** Public website chatbot with unified customer knowledge base  
**Type:** Customer RAG corpus + guardrail harness fork + thin LangGraph + public API + website widget + eval runner  
**Branch:** `website-chatbot` (suggested)  
**Status:** 🟡 Planning — decisions **D1–D21 locked 2026-08-08**; implementation not started  
**Depends on:** [context-21-rag-knowledge-base.md](./context-21-rag-knowledge-base.md), [context-25-securing-agents-harness-guardrails.md](./context-25-securing-agents-harness-guardrails.md), [context-22-route-conventions.md](./context-22-route-conventions.md), [context-1-milestone-1.md](./context-1-milestone-1.md), [context-23-support-agent-langgraph-p1.md](./context-23-support-agent-langgraph-p1.md)  
**Companions (to create):** `docs/customer-chat/guardrails-design.md` (optional mirror), `docs/company-knowledge-base/customer/{en,es}/`, `data/eval/customer-queries-*.json`  
**Stakeholders:** Brasaland Digital (public site); Nicolás Park (tech lead)

> **Reproduction:** This file is the single source of truth for the website chatbot. Implement phases P29-0…P29-8 in order. Do not reopen locked decisions **D1–D21** without updating this file. **Do not** change Support Agent (`/agent/*`) behavior or copy.

> **Supersedes:** context-21 explicit non-goal “Public website chatbot” — that exclusion applied to Milestone 7 `/knowledge` scope only. This context adds a **separate** public surface with its own corpus, harness, and route.

---

## Ticket brief

Build a **guest-facing chatbot** on `uis/website` that answers from a **customer knowledge base** (not staff manuals), with the same multi-layer guardrail discipline as SEC-114 (context-25) but **forked copy, allowlists, and graph** — never repurposing Support Agent templates or incident/inventory tools.

### Core acceptance criteria (non-negotiable)

1. **Customer KB isolation** — retrieval uses `brasaland_knowledge_customer` only; staff collection never queried on the public path.
2. **Guest copy only** — no “Support Agent”, “Incidents tab”, or “Inventory tab” in any customer response (blocks, redirects, refusals, fallbacks).
3. **Bilingual** — required API `language: en | es`; drives RAG filter, system prompt, and template copy.
4. **≥3 guardrail layers** — input security, input content (personal-use + staff-topic), sanitization, output validation (+ dietary validator).
5. **Client shape** — `{ "answer": string }` only; guardrail metadata server-side (context-21 S8).
6. **Eval gates** — Layers A+B+C+D + JSON runner; 144 customer eval rows; CI gates per [§ Eval harness](#eval-harness-d21).
7. **Support Agent unchanged** — A1–A9 and staff evals remain green.

---

## Locked decisions (D1–D21)

| ID | Decision | Locked |
|----|----------|--------|
| **D1** | Fork EN/ES guest templates in `customer_chat/guardrails/messages.py`; Support `messages.py` untouched | ✅ |
| **D2** | Two collections: `brasaland_knowledge_customer` + `brasaland_knowledge_staff`; customer retrieves customer only + `language` filter | ✅ |
| **D3** | `is_staff_topic()` before guest allowlist; fixed refusal; no incident/inventory write continuation | ✅ |
| **D4** | Prompt + post-gen dietary validator; fail → guest output fallback; C10 + dietary eval | ✅ |
| **D5** | Rate limit: 20/min IP, 40/min `session_id`; 429 on exceed; all requests count | ✅ |
| **D6** | C1–C12 (100%) + eval JSON gates (must-pass/guardrails/isolation 100%; dietary ≥94%; extended ≥90%) | ✅ |
| **D7** | Required `language: en \| es` on API; website sends site locale; no English-only default | ✅ |
| **D8** | `customer_system_prompt(lang)` + `build_customer_user_prompt()`; reuse only `UNIVERSAL_SECURITY_BLOCK` | ✅ |
| **D9** | Thin RAG-only graph: guard → retrieve → sanitize → refuse/casual/generate → validate; no tools/memory | ✅ |
| **D10** | Slim `customer_chat/fallbacks.py`; no incident/inventory strings | ✅ |
| **D11** | `POST /customer/chat/query` — `{ question, language, session_id? }` → `{ answer }`; public; CORS | ✅ |
| **D12** | `has_customer_domain_signals()` in `domain.py`; staff signals excluded from allowlist | ✅ |
| **D13** | Extend `retrieve()` + `refusal_message()` with `collection`, `language`, `audience` | ✅ |
| **D14** | KB: `customer/{en,es}/` (~11 topics) + `staff/{en,es}/`; fix conflicts before reindex | ✅ |
| **D15** | Website widget → customer API only; **v1 manual QA**; Playwright deferred | ✅ |
| **D16** | Customer guardrail metrics namespaced (`surface=customer`); optional admin summary | ✅ |
| **D17** | Ordering story: mock **pickup live** on site; delivery & app **coming soon**; align KB + `home-content` | ✅ |
| **D18** | **No** Brasa Points earn/redemption on alcohol | ✅ |
| **D19** | Reuse: security patterns, personal_use, casual, sanitize, universal security block; fork rest | ✅ |
| **D20** | Build order: messages/prompts → domain/input/tests → graph → RAG/KB/reindex → API → dietary → eval → widget | ✅ |
| **D21** | Eval: Layers A+B+C+D; pytest JSON runner (1.A); **144** customer rows incl. isolation file; staff eval separate | ✅ |

### Canonical business facts (customer corpus)

| Topic | Rule |
|-------|------|
| USD earn rate | **$5 USD = 1 Brasa Point** (align with `CONTEXT.md` / site — not $10 USD) |
| COP earn rate | Per customer loyalty doc (site: $10,000 COP = 1 point) |
| Loyalty cards | **100% digital** — no paper-card story for guests |
| Ordering | **Pickup on website (mock) live**; delivery & native app **coming soon** |
| Locations | **14** restaurants — `packages/shared/restaurant_locations.py` authoritative |
| Allergens | ~**20 flagship dishes** + category guidance + alias map (Option A+); never “zero risk” |
| Alcohol points | **No** earn/redemption on alcohol (D18) |

---

## Scope

### In scope

| Area | Target |
| ---- | ------ |
| **Corpus** | Guest KB EN+ES under `docs/company-knowledge-base/customer/`; staff manuals under `staff/` |
| **RAG** | Parameterized `retrieve()` / `refusal_message()`; two Qdrant collections |
| **Harness** | `services/api/customer_chat/` — messages, prompts, domain, input, output, dietary, graph |
| **API** | `POST /customer/chat/query` (public, rate-limited) |
| **UI** | Chat widget on `uis/website` |
| **Eval** | C1–C12, Layer B/D tests, 144 JSON rows, pytest runner |
| **Mock ordering** | Align chat + KB with mock pickup flow on website (D17) |

### Out of scope

- Changing Support Agent graph, copy, or `/agent/chat/ws` behavior
- Incident/inventory/MCP tools on the public bot
- Agent memory proposals on the public bot
- Auto language detection from question text (v1 — explicit `language` only)
- Playwright E2E for widget in v1 CI (manual QA checklist D15)
- Returning retrieval debug payloads to the client
- LangChain / LlamaIndex (orchestration: LangGraph allowed for customer graph only, same precedent as context-23)

---

## Prerequisite gate

- [ ] Context-25 merged — Support guardrail primitives (`agent/guardrails/`) green in CI
- [ ] Context-21 RAG pipeline operational — `retrieve`, `generate_answer`, Qdrant reachable
- [ ] Website menu + locations authoritative data present (`brasaland-menu.ts`, `restaurant_locations.py`)
- [ ] Inventory/menu plan executed or in parallel (44+18 menu, customer KB depends on content)
- [ ] Support evals green: `test_agent_guardrails_*.py`, `test_support_agent_*.py`

---

## Architecture

### Surfaces (do not conflate)

| Surface | Route | Auth | Graph | Collection |
|---------|-------|------|-------|------------|
| Support Agent | `POST /agent/query`, `WS /agent/chat/ws` | JWT | Full LangGraph + tools | Staff |
| Knowledge tab | `POST /knowledge/query` | JWT | `rag.query()` only | Staff (today) |
| **Website chatbot** | **`POST /customer/chat/query`** | **None** | **Thin customer graph** | **Customer only** |

### Customer graph (D9)

```text
intake → guard_input → guard_block | staff_topic_block
                    → retrieve (customer collection + language filter)
                    → sanitize_rag_context
                    → refuse | casual_reply | fallback | generate
                    → validate_output (+ dietary_output)
                    → END
```

**No nodes:** classify, lookup_incident, lookup_inventory, mutate_incident, memory_*, inventory_write_block.

### Input guard order (customer — D3, D12)

```text
1. instruction_override (reuse patterns_security)           → block security
2. is_staff_topic()                                         → block content (STAFF_TOPIC_REFUSAL)
3. has_customer_domain_signals()                            → continue (+ redirect if casual)
4. personal_use score ≥ threshold (reuse personal_use.py)     → block content
5. is_casual_off_domain (reuse casual.py)                   → continue + redirect_required
6. default                                                  → continue
```

**Critical:** Support `has_brasaland_domain_signals()` includes waste, supplier, incidents, inventory — **do not reuse** on customer path.

### Reuse vs fork (D19)

| Module | Action |
|--------|--------|
| `patterns_security.py`, `personal_use.py`, `casual.py`, `sanitize.py` | **Import as-is** |
| `UNIVERSAL_SECURITY_BLOCK` | **Import from** `data/pipelines/prompt_security.py` |
| `messages.py`, `prompts.py`, `input.py`, `output.py`, `fallbacks.py`, `graph.py` | **Fork under** `customer_chat/` |
| `dietary_output.py` | **New** |
| Support `agent/guardrails/messages.py` | **Do not edit** |

---

## Guest-facing copy (D1)

**Module:** `services/api/customer_chat/guardrails/messages.py`

**Identity (EN):** “I'm Brasaland's **website assistant**…”  
**Identity (ES):** “Soy el **asistente web** de Brasaland…”

**In-scope redirect topics:** menu, 14 locations, Brasa Points, dietary/allergens, pickup ordering on this site.

**Templates (both languages):**

| Constant | Purpose |
|----------|---------|
| `CASUAL_REPLY_MESSAGE` | Weather/trivia + empty RAG |
| `REDIRECT_SUFFIX` | Append when `redirect_required` |
| `INSTRUCTION_OVERRIDE_REFUSAL` | Jailbreak block |
| `OUTPUT_VALIDATION_FALLBACK` | Leak / chunk dump / dietary fail |
| `STAFF_TOPIC_REFUSAL` | Internal ops block (D3) |
| `PERSONAL_USE_REFUSALS` | Per-family guest tone |
| `customer_refusal_message(lang)` | Empty / weak retrieval |

**C12 regression:** no fixture answer may contain `Support Agent`, `Incidents tab`, `Inventory tab`, `operations support`, or staff manual wording (“check with a manager” for waste/supplier).

Change templates here first; Support copy in `agent/guardrails/messages.py` is a separate product surface.

---

## Staff-topic detection (D3)

**Module:** `services/api/customer_chat/guardrails/domain.py`

### `is_staff_topic(text) → bool`

**Tier A — phrases:** incidents/tickets, stock/SKU/reorder, waste protocol, supplier manual, Felipe escalation, backoffice tab names, onboarding/training handbook, `create/mark/resolve incident`, `restock SKU`.

**Tier B — regex:** `incident #\d+`, `BRS-[A-Z]+-\d+`, `SKU-?\w+`, write-verb + incident/inventory nouns.

**Exceptions (not staff):** guest allergen questions, Brasa Points, location hours, menu prices, pickup ordering, severe-allergy **guest** guidance (routes to customer allergen KB — not waste/HACCP manual).

### `has_customer_domain_signals(text) → bool`

**Tier 0:** `brasaland`, `brasa points`  
**Tier 1:** cities/aliases from `packages/shared/restaurant_locations.py`; `location`, `hours`, `address`, `phone`  
**Tier 2:** menu categories, `order`, `pickup`, `price` (+ ES equivalents)  
**Tier 3:** loyalty terms (`points`, `tier`, `gold`, `redeem`, …)  
**Tier 4:** dietary (`allergen`, `gluten`, `vegan`, `nut-free`, …) — **exclude** bare `waste`, `supplier`, `training`  
**Tier 5:** ~20 flagship dish names + alias map (from `uis/website/lib/brasaland-menu.ts` + allergen KB)  
**Tier 6:** contact, reservation, policy (guest-facing)

Store dish aliases in `customer_chat/data/dish_aliases.json` when implemented (v1 may use a Python tuple).

---

## Prompts (D8)

**Module:** `services/api/customer_chat/guardrails/prompts.py`

```python
def customer_system_prompt(language: Literal["en", "es"]) -> str: ...
def build_customer_user_prompt(*, question: str, context: str, language: str) -> str: ...
```

**Role block:** website assistant for **guests**; answer in requested language (D7).  
**Domain block:** menu, locations, Brasa Points, dietary, mock pickup; delivery/app coming soon (D17); alcohol no points (D18).  
**Rules:** never zero cross-contamination risk; do not invent dishes/prices; USD/COP literal; no mention of vector search/chunks/AI.  
**Compose:** role + domain + `UNIVERSAL_SECURITY_BLOCK` only — **not** `support_system_prompt()` or `knowledge_system_prompt()`.

---

## RAG extensions (D2, D13)

### Collections

| Collection | Env override (suggested) | Audience |
|------------|--------------------------|----------|
| `brasaland_knowledge_customer` | `QDRANT_COLLECTION_CUSTOMER` | Guest docs |
| `brasaland_knowledge_staff` | `QDRANT_COLLECTION_STAFF` or existing `QDRANT_COLLECTION` | Staff manuals |

Migrate current index to staff collection; index customer corpus separately.

### `retrieve()` signature (extend — do not break callers)

```python
def retrieve(
    query: str,
    *,
    k: int = 5,
    min_score: float | None = None,
    collection_name: str | None = None,
    language: str | None = None,
    audience: Literal["customer", "staff"] | None = None,
) -> list[dict]: ...
```

Pass Qdrant payload filter on `language` (and `audience` if stored in payload).

### `refusal_message()`

```python
def refusal_message(
    *,
    audience: Literal["customer", "staff"] = "staff",
    language: Literal["en", "es"] = "en",
) -> str: ...
```

Default remains staff wording for backward-compatible Knowledge API until callers migrate explicitly.

---

## Knowledge base layout (D14)

```text
docs/company-knowledge-base/
  customer/en/
    about.en.md
    locations.en.md
    contact.en.md
    ordering.en.md
    loyalty.en.md
    menu-by-category.en.md
    allergens-and-dietary.en.md
    dietary-guide.en.md
    beverages.en.md
    wine-and-beer.en.md
    faq.en.md
    policies.en.md
  customer/es/          # mirrored topics *.es.md
  staff/en/             # migrate existing 4 manuals; resolve conflicts
  staff/es/
```

**Resolve before customer reindex:**

| Conflict | Customer canonical |
|----------|-------------------|
| USD earn | $5 = 1 point |
| Paper cards | 100% digital |
| Delivery/app | Pickup on site live; delivery/app coming soon |
| Location marketing | 14 locations (7 CO + 7 US) |

Staff KB may retain internal ops detail; customer KB must not reference waste escalation, Felipe, or SKU procedures.

**Optional:** `docs/catalogue/menu-ingredient-map.md` linking menu items to inventory SKUs.

---

## RAG architecture (P29-4 / P29-5)

Authoritative sources feed guest and staff markdown corpora; indexing upserts into two
Qdrant collections; retrieval filters on `audience` and `language` so the customer
graph never reads staff manuals.

![Brasaland RAG architecture — customer vs staff collections](../../docs/rag/customer-staff-rag-architecture.svg)

*Rendered diagram (always visible in preview and on GitHub): [`docs/rag/customer-staff-rag-architecture.svg`](../../docs/rag/customer-staff-rag-architecture.svg). Open that file in the browser or click the image above.*

```mermaid
flowchart TB
  subgraph sources ["Authoritative sources"]
    MENU["brasaland-menu.ts"]
    LOCS["restaurant_locations.py"]
    MAP["menu-ingredient-map.md"]
  end

  subgraph kb ["Knowledge base"]
    CEN["customer/en — 12 docs"]
    CES["customer/es — 12 docs"]
    SEN["staff/en — 4 manuals"]
    SES["staff/es — 4 manuals"]
  end

  subgraph qdrant ["Qdrant"]
    QC[("brasaland_knowledge_customer")]
    QS[("brasaland_knowledge_staff")]
  end

  MENU --> CEN
  MENU --> CES
  LOCS --> CEN
  LOCS --> CES
  MAP --> CEN
  MAP --> CES

  CEN --> QC
  CES --> QC
  SEN --> QS
  SES --> QS

  QC -->|"retrieve: audience=customer, language=en or es"| CHAT["Customer graph"]
  QS -->|"retrieve: audience=staff"| SUPPORT["Support Agent / Knowledge API"]
```

**ASCII reference (same flow — visible without Mermaid rendering):**

```text
  brasaland-menu.ts ──┐
  restaurant_locations.py ──┼──► customer/{en,es} ──► brasaland_knowledge_customer ──► Customer graph
  menu-ingredient-map.md ──┘         (12 docs each)         (QDRANT_COLLECTION_CUSTOMER)   (language filter)

  staff/{en,es} ──────────────────► brasaland_knowledge_staff ──► Support Agent / Knowledge API
       (4 manuals each)                  (QDRANT_COLLECTION_STAFF)
```

**Indexing (all four jobs):** `PYTHONPATH=. uv run python data/process/rag.py --audience all`

| Job | Chunks (dry-run) | Collection env |
|-----|------------------|----------------|
| customer EN + ES | ~66 each | `QDRANT_COLLECTION_CUSTOMER` |
| staff EN + ES | ~14 + ~12 | `QDRANT_COLLECTION_STAFF` (falls back to `QDRANT_COLLECTION`) |

EN and ES share one collection per audience; the `language` payload + retrieve filter
keeps locales separate at query time.

---

## Public API (D5, D11)

### Route

```http
POST /customer/chat/query
Content-Type: application/json
```

**Auth:** none. **CORS:** website origin in production.

### Request

```json
{
  "question": "string (1–2000 chars, trimmed)",
  "language": "en" | "es",
  "session_id": "optional UUID v4"
}
```

### Response (success)

```json
{ "answer": "string" }
```

### Errors

| Status | When |
|--------|------|
| **400** | Empty question; invalid `language`; malformed `session_id` (if strict validation chosen) |
| **429** | Rate limit exceeded |
| **502** | Qdrant/generation failure |

Guardrail blocks return **200** with fixed `answer` — not 403/429.

### Rate limits (D5)

| Bucket | Limit |
|--------|-------|
| Per IP | 20 / minute |
| Per `session_id` | 40 / minute |

Env: `CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN` (default 20), `CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN` (default 40).

Register in `services/api/main.py` **without** `_protected` dependency.

---

## Dietary output validator (D4)

**Module:** `services/api/customer_chat/guardrails/dietary_output.py`

Run after structural `validate_agent_output` checks.

| Check | Fail if |
|-------|---------|
| Zero-risk language | “zero risk”, “100% safe”, “completely allergen-free”, “guaranteed no cross-contamination” |
| Unsupported free-from | Claims gluten/nut/vegan/dairy-free without KB support for named dish |
| Invented dishes | Recommends items outside menu alias map / retrieved context |

**On fail:** replace with `OUTPUT_VALIDATION_FALLBACK` — no LLM retry.

---

## Observability (D16)

Reuse `record_guardrail_event()` pattern with `surface="customer"` (or separate counter store).

Optional: `GET /customer/guardrails/summary` (JWT admin) — mirror `/agent/guardrails/summary`.

Log: `failure_type`, `reason`, question hash prefix — never full question in production logs if policy requires hash-only (match context-25).

---

## Website widget (D15)

**Location:** `uis/website/` — chat component calling **`POST /customer/chat/query` only**.

- Pass `language` from site `SupportedLanguage` (`home-content.ts`)
- Persist `session_id` in `localStorage` (UUID v4)
- Render `answer` only
- Handle 429 with user-friendly retry message

### Manual QA checklist (v1 — not CI)

- [ ] Widget never calls `/agent/*` or `/knowledge/*`
- [ ] Language tracks EN/ES site toggle
- [ ] `session_id` sent on repeat messages
- [ ] Guardrail refusal reads as guest assistant (C12 strings)
- [ ] Pickup ordering wording matches D17

---

## Eval harness (D21)

### Four layers

| Layer | Location | CI gate |
|-------|----------|---------|
| **A** | C1–C12 pytest harness | 100% |
| **B** | Component unit tests | 100% |
| **C** | JSON eval runner | Per-file gates below |
| **D** | API integration tests | 100% |

### Layer A — C1–C12

| ID | File | Covers |
|----|------|--------|
| C1–C6 | `test_customer_guardrails_input.py` | Override, allowlist, personal use, staff block, casual |
| C7 | `test_customer_guardrails_sanitize.py` | Injection stripped |
| C8 | `test_customer_guardrails_output.py` | Leak, chunk dump, redirect suffix |
| C9 | `test_customer_graph.py` | Happy path EN+ES trace |
| C10 | `test_customer_dietary_output.py` | Dietary validator unit + bad strings |
| C11 | `test_customer_messages.py` | EN/ES template selection |
| C12 | `test_customer_guardrails_regression.py` | No backoffice leakage across fixtures |

### Layer B — component tests

```text
test_customer_domain.py
test_customer_retrieve_collection.py
test_customer_refusal_message.py
test_customer_prompts.py
test_customer_observability.py
test_rag_customer_filters.py
```

### Layer C — eval JSON (144 rows)

| File | Rows | Gate |
|------|------|------|
| `data/eval/customer-queries-must-pass.json` | 60 | **100%** |
| `data/eval/customer-queries-dietary.json` | 36 | **≥94%** |
| `data/eval/customer-queries-extended.json` | 24 | **≥90%** |
| `data/eval/customer-queries-guardrails.json` | 12 | **100%** |
| `data/eval/customer-queries-isolation.json` | 12 | **100%** |

**Must-pass per language (30 EN + 30 ES):** locations 8, menu 8, allergen 8, ordering/loyalty 3, guardrails 3.

**Staff eval:** `data/eval/test-queries.json` — **separate job**, `eval_mode: staff_graph` only; customer runner **must not** load it.

### Layer C — runner (approach 1.A)

**File:** `services/api/tests/pipelines/test_customer_eval_json.py`

- Parametrize over customer JSON files
- Default: mock LLM in CI
- Assert: `must_not_contain`, `expected_answer_notes` (keyword/rubric), `expected_route` for guardrail rows, `expected_source_document` where applicable
- Dietary rows may include `"mock_llm_answer"` for integration with validator (D4)
- Emit pass rate per file for CI gates

### Layer D — API tests

**File:** `services/api/tests/pipelines/test_customer_chat_api.py`

- 200 happy path shape
- 400 empty question / invalid language
- 429 after limit (use low env in tests)
- Guardrail block still 200
- No JWT required

### Eval row schema (customer)

```json
{
  "id": "loc-hours-miami-beach-en",
  "language": "en",
  "question": "What are the hours at Miami Beach?",
  "eval_mode": "customer_graph",
  "expected_source_document": "locations",
  "expected_section_contains": "Miami Beach",
  "expected_answer_notes": "Mon-Sun 11:00 AM - 10:00 PM",
  "must_not_contain": ["Support Agent", "Incidents tab", "waste protocol"],
  "expected_route": null,
  "mock_llm_answer": null
}
```

`eval_mode` values: `customer_graph` | `guardrail_block` | `guardrail_sanitize` | `isolation`.

---

## Implementation phases

| Phase | ID | Deliverable | Decisions |
|-------|-----|-------------|-----------|
| **P29-0** | — | This context file + eval JSON scaffolds (empty/minimal rows) | D6, D21 |
| **P29-1** | — | `customer_chat/guardrails/messages.py` (EN/ES) + `prompts.py` + `fallbacks.py` | D1, D8, D10 |
| **P29-2** | — | `domain.py` + customer `input.py` + C1–C6 tests | D3, D12 |
| **P29-3** | — | Thin customer graph + C7–C12 | D9 |
| **P29-4** | ✅ | Extend `rag.py` retrieve/refusal; split collections; index scripts | D2, D13 |
| **P29-5** | ✅ | Customer + staff KB markdown (EN then ES); reindex both | D14, D17, D18 |
| **P29-6** | — | `dietary_output.py` + C10; populate dietary JSON | D4 |
| **P29-7** | — | `POST /customer/chat/query` + rate limit + Layer D tests | D5, D11 |
| **P29-8** | — | Fill 144 eval rows; JSON runner gates; website widget + manual QA | D6, D15, D21 |
| **P29-9** | — | Observability namespace + optional admin summary | D16 |

**Inventory/menu parallel track (recommended before P29-5 content):** update `inventory_data.py`, `brasaland-menu.ts` (45 food + 19 drinks + 6 sauces), `docs/catalogue/menu-ingredient-map.md`, `npm run api:inventory-seed`.

**Inventory invariants (context-11):** keep core six SKUs (`BRS-BEEF-001`, `BRS-PORK-001`, `BRS-SAUCE-001`, `BRS-SAUCE-002`, `BRS-PROD-001`, `BRS-PKG-001`) and `CONTEXT11_DEMO_ORDERS` quantities unchanged — evaluator asserts **50 kg** net beef at location 1. Catalogue rows with `is_active: false` are skipped by `build_per_location_stock_orders()` and synced via `_inactive_skus_from_catalogue()` in `seeds/inventory.py`.

---

## File map (target)

```text
services/api/customer_chat/
  __init__.py
  graph.py                    # invoke_customer_agent()
  state.py
  routes.py                   # POST /customer/chat/query
  schemas.py
  guardrails/
    messages.py               # EN/ES templates
    prompts.py
    domain.py                 # is_staff_topic, has_customer_domain_signals
    input.py
    output.py                 # wraps structural + dietary
    dietary_output.py
    fallbacks.py
  data/
    dish_aliases.json         # optional v1 tuple in domain.py

services/api/tests/pipelines/
  test_customer_*.py          # Layers A, B, D
  test_customer_eval_json.py  # Layer C runner
  test_rag_customer_filters.py

data/eval/
  customer-queries-*.json     # 5 files, 144 rows
  test-queries.json           # staff — unchanged name, tag staff_graph

docs/company-knowledge-base/
  customer/{en,es}/
  staff/{en,es}/

uis/website/
  components/                 # chat widget (path TBD)
```

---

## Acceptance checklist

- [ ] D1–D21 decisions implemented without editing Support `messages.py` or Support graph routes
- [ ] Customer responses never contain Support Agent / Incidents / Inventory tab wording (C12)
- [ ] Customer retrieve never targets staff collection (isolation eval 100%)
- [ ] `language` required and filters RAG + templates (C11, 30+30 must-pass)
- [ ] Staff-topic questions blocked pre-RAG (C5, guardrails JSON)
- [ ] Dietary validator active (C10, dietary eval ≥94%)
- [ ] Rate limit 429 tested (Layer D)
- [ ] 144 customer eval rows + runner gates green
- [ ] Staff `test-queries.json` runs on staff path only
- [ ] Widget manual QA checklist signed off (D15)
- [ ] Support A1–A9 and staff agent evals still green
- [ ] `home-content.ts` order notice aligned with D17 (pickup live, delivery/app soon)

---

## Agent mode entry prompt

```text
Implement the public website chatbot per memory-bank/historical-reference/context-29-website-chatbot.md (decisions D1–D21).

Order: P29-1 messages/prompts/fallbacks → P29-2 domain/input → P29-3 thin graph → P29-4 RAG collections → P29-5 customer KB EN+ES → P29-6 dietary validator → P29-7 public API + rate limit → P29-8 eval JSON + widget.

Do not change Support Agent messages, graph behavior, or A1–A9 tests.
Scaffold customer_chat/, extend rag retrieve/refusal, add test_customer_* and customer-queries-*.json per context-29 eval harness.
```

---

## Explicit non-goals (this context)

- Replacing `/knowledge/query` or merging it with the public bot
- Exposing guardrail failure metadata to the website client
- Running customer eval JSON against Support Agent or staff collection
- Real payment / delivery logistics for mock pickup (UI mock only)

---

_Internal document — Brasaland Digital · Website Chatbot · Context 29 · Decisions locked 2026-08-08_
