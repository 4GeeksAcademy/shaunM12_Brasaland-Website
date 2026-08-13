# Shared TypeScript (`src/`)

Cross-app business logic for Brasaland (Milestone 2). Imported by the public website, backoffice data-processing demos, and root Vitest suite.

> Parent: [../README.md](../README.md) · API validation mirror: [../services/api/registrations/validators.py](../services/api/registrations/validators.py)

## Layout

| Path | Role |
| ---- | ---- |
| `types/models.ts` | Domain types — `BrasaPointsRegistration`, countries/cities, dietary/discovery enums |
| `utils/validations.ts` | `validateBrasaPointsRegistration`, location helpers (`getFavoriteLocationsByCountry`, `resolveCityForFavoriteLocation`, …) |
| `utils/transformations.ts` | Registration analytics transforms (`buildRegistrationDashboard`, city count buckets for all Brasaland cities) |
| `validation-shared.js` | Location/city data shared with legacy static form and Python seeds |

## Brasa Points validation parity (Context 31)

Server and client share rules via fixture-driven tests:

- Fixture: [`data/eval/brasa-points-validation-cases.json`](../data/eval/brasa-points-validation-cases.json)
- Python: `services/api/tests/test_registrations_validators.py`
- TypeScript (root): `tests/validations.test.ts`
- TypeScript (website): `uis/website/tests/brasa-points-validation-parity.test.ts`

## Commands

```bash
# From repo root (requires npm install --ignore-scripts if puppeteer postinstall fails)
npm run typecheck
npm test
npm run demo   # optional CLI demo of shared utilities
```

Website re-exports validation through `uis/website/lib/brasa-points-form.ts` (`externalDir` in Next.js config).
