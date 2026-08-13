# Context 32 — Backoffice & showcase portfolio polish

**Ticket:** Portfolio / demo readiness pass across public site cross-links and key backoffice ops surfaces  
**Type:** UX + copy + seed/data readiness (not a new course milestone)  
**Status:** 🟢 **Documented** — work landed in working tree alongside Contexts 29–31 follow-through  
**Depends on:** Existing milestone specs (esp. contexts 6, 11–13, 16, 21, 23–28, 30–31)  
**Companion:** Root [README.md](../../README.md) showcase section · [`.cursor/rules/no-destructive-seed-wipe.mdc`](../../.cursor/rules/no-destructive-seed-wipe.mdc)

> **Authority rule:** This file does **not** reopen locked milestone decisions (routing, RAG, agent graphs, SSE/WS contracts, telemetry schemas). It records **why** we polished UIs and seeds for portfolio demos, and what must **not** be done (client-side traces, destructive wipes without explicit ask).

---

## Ticket brief

After milestone features were functionally complete, the monorepo still read uneven for an **AI Engineering portfolio review**: inconsistent page headers, sparse or noisy demo data, jargon-heavy Support copy, and missing “wow path” guidance. This pass made showcase surfaces **scannable in ~30 seconds** and **demo-safe**, without redesigning products or changing agent/API contracts.

### Core acceptance (this pass)

1. **Shared header pattern** on polished ops pages: short eyebrow + operational title + plain-language lead (+ related links where useful).
2. **Demo data** available via safe `npm run demo:seed` (no wipe by default); wipe only when explicitly requested.
3. **Support** positioned as Operations Agent with a labeled showcase path — **without** exposing `trace_events` / tool payloads to the browser (context-23 non-goal preserved).
4. **Knowledge vs Support** clearly differentiated (manuals RAG vs live tools + policy).
5. **No secrets** in docs or examples — only `.env.example` placeholders and localhost URLs.

---

## Rubric used (portfolio polish)

| Do | Don’t |
| -- | ----- |
| Clarify eyebrow / title / lead | Full visual redesign or dashboard-ify every page |
| Light UX that unlocks demos (filters, chips, empty states) | Invent APIs or leak server-side traces to the client |
| Append / fill seed data safely | Wipe inventory/telemetry unless user asks |
| Cross-link related surfaces | Merge distinct analytics products into one page |
| Additions OK if they stay in milestone requirements | “Showcase” features that violate locked non-goals |

**Stretch (AI-eng wow) deliberately deferred:** per-answer route/tool strips, collapsible LangGraph timelines, LangSmith embeds — those would require changing the answer-only / server-side-trace contract.

---

## Why this work existed

Interviewers and reviewers do not read every milestone doc. They open the app and judge:

- Can I tell what this page **is** in two seconds?
- Is there a **path** that shows AI systems (routing, tools, RAG, memory, real-time)?
- Does the data look **intentional**, or empty / spammy?

This pass optimized for that review, not for new milestone checkboxes.

---

## Change log by area (what + why)

### A. Cross-app shell & demo seed (foundation)

| Change | Why |
| ------ | --- |
| `NEXT_PUBLIC_BACKOFFICE_URL` / `NEXT_PUBLIC_WEBSITE_URL` (+ Docker variants) | Staff login ↔ Public site links work in local and Compose (ports flip) |
| Website `SiteShell`, language provider, Staff login links | One coherent guest shell; bilingual without duplicated chat mounts |
| Backoffice `PublicSiteLink` in session bar | Reviewers can hop guest ↔ staff without hunting URLs |
| `npm run demo:seed` / `seeds/demo.py` (safe fill) | Dashboards look finished without destroying live catalogue |
| Cursor rule + agents.md: no destructive wipe unless asked | Prevent accidental `TRUNCATE` during polish sessions |

### B. Operations Analytics

| Change | Why |
| ------ | --- |
| New `/operations-analytics` tab over `GET /telemetry/report` | Ops KPIs existed in API but had no peer UI to Website/Registration Analytics |
| Naming “Operations Analytics” (not “Ops Telemetry”) | Matches analytics family; distinct from weekly `/reporting` pipeline |

### C. Suppliers

| Change | Why |
| ------ | --- |
| Categories `seafood` and `alcohol` (API + UI) | Catalogue realism for Brasaland menu (seafood + beverage alcohol SKUs) |
| US-majority seed append + inventory category mapping | Demo stock screens show believable supplier links |
| Merge categories on existing name+country | Avoid duplicate supplier rows when re-seeding |

### D. Inventory / Stock Control

| Change | Why |
| ------ | --- |
| Portfolio headers (`Inventory` / **Stock Control**, inbound/outbound titles) | Ops language, not “products CRUD” |
| Summary cards, search, stock chips, category chips, pagination | Reviewers can find “needs attention” stock quickly |
| Default chip bias toward attention states | Demo highlights risk, not only healthy stock |
| Batched stock on `GET /products` | Fix N+1 so catalogue stays snappy with seeded SKUs |
| Tests for catalog helpers + supplier utils | Keep filter logic from regressing |

### E. Reporting

| Change | Why |
| ------ | --- |
| Light header/copy only (`Reporting` / **Weekly Performance**) | Sparse pipeline data — heavy chrome would look emptier |
| Quieter “Refresh weekly KPIs” + Ops Analytics link | Clarify this page ≠ live telemetry report |

### F. Knowledge

| Change | Why |
| ------ | --- |
| `Knowledge` / **Company Knowledge Base** + manuals-only lead | Stop reading as a second Support chat |
| Topic chips, ops-question hint → Support, session recent Qs, copy answer | Friendlier RAG demo without claiming live tools |
| Maintenance grouping for reindex | Don’t lead demos with ops chrome |

### G. RFP

| Change | Why |
| ------ | --- |
| `RFP` / **Proposal Intake**; detail **Ticket workspace** | Portfolio-readable titles |
| Step strip Upload → Analyze → Draft → Approve | Makes Milestone 9 lifecycle visible without new APIs |
| Queue copy clarity | Reduce “what do I do next?” friction |
| Bulk delete of re-upload noise (demo DB hygiene) | Duplicate seed PDF re-uploads cluttered status story; curated statuses demo better |

### H. Support (Operations Agent) — primary AI showcase

| Change | Why |
| ------ | --- |
| Eyebrow `Support`, title **Operations Agent** | Drop “Brasaland Support Agent” / jargon headline |
| Plain lead + Related: Knowledge · Incidents · Inventory | Position vs RAG-only and vs managers |
| Labeled showcase chips (Live incidents / Inventory / Policy / Memory) | Forces distinct agent capabilities in one demo path |
| Tips cleanup + **Advanced** (multi-tab sync, interrupt) | Keep eng-deep tips off the default surface |
| Memory confirm one-liner + existing coaching UI | Surfaces MEM-092 HITL without new APIs |
| Sticky composer, You/Agent labels, copy answer | Minor affordances; copy answer is convenience for notes — not a core agent feature |
| Nav tab shortened to **Support** | Match eyebrow pattern used elsewhere |

**Preserved requirement:** answers remain client-facing text only; `trace_events` stay server-side (context-23). Showcase routing via **demo script + evals/logs**, not by shipping traces to the UI.

---

## Explicit non-goals (still locked)

- Returning graph `trace_events`, tool envelopes, or RAG chunks on Support HTTP/WS responses  
- New Support page or replacing LangGraph / MCP architecture  
- Merging Knowledge into Support (or vice versa)  
- Destructive inventory/telemetry wipe as default demo step  
- Committing real `.env`, API keys, JWTs, or private keys  

---

## Key paths (for future agents)

| Area | Paths |
| ---- | ----- |
| Spec (this file) | `memory-bank/historical-reference/context-32-backoffice-portfolio-polish.md` |
| Demo seed | `services/api/seeds/demo.py`, root `package.json` `demo:seed` |
| Suppliers | `services/api/suppliers/constants.py`, `seeds/suppliers_data.py`, `uis/backoffice/lib/supplier-constants.ts` |
| Inventory UX | `uis/backoffice/components/inventory/ProductCatalog.tsx`, `lib/inventory-catalog.ts`, `inventory/repository.py` (batch stock) |
| Ops analytics | `uis/backoffice/app/operations-analytics/`, `lib/ops-telemetry.ts` |
| Knowledge / Support / RFP / Reporting UIs | `uis/backoffice/app/{knowledge,support,rfp,reporting}/` |
| Cross-app URLs | `uis/website/lib/backoffice-url.ts`, `uis/backoffice/lib/website-url.ts`, `.env.example` |
| Wipe guard | `.cursor/rules/no-destructive-seed-wipe.mdc`, `agents.md` |

---

## How to demo (Support-focused)

1. Seed safely: `npm run demo:seed`  
2. Ensure API + Qdrant + MCP for live incident tools  
3. Open `/support` → run showcase chips in order: incidents → inventory → policy → memory  
4. Contrast with `/knowledge` for manuals-only RAG  
5. Optional: Incidents / Inventory tabs to show the same data as managers  

Full guest→analytics path: root README **5-minute showcase demo**.

---

## Commit / security notes

- Keep **`.env` gitignored**; only commit **`.env.example`** with placeholders and localhost public URLs.  
- Do not paste live `DATABASE_URL`, JWT secrets, or Gemini keys into this file or READMEs.  
- `.cursor/rules/*.mdc` may be committed (process rules, no secrets).  

---

_Internal document — Brasaland · Context 32 · Portfolio polish retrospective_
