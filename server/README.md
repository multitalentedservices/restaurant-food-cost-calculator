# Calculator lead-capture backend
Built 2026-11-30 (fix pass) — the production attach point documented in
`docs/architecture.md` since 2026-11-23, now implemented.

- `POST /v1/calculator/leads` — validates and stores a calculator lead
  (`{name, business, whatsapp, estimate?}` — same shape/rules as js/app.js).
  Responses: 201 `{ok, id, duplicate, receivedAt}` · 400 validation/invalid JSON ·
  405 wrong method · 413 body > 16 KB. `GET /health` reports the stored count.
- Run: `node server/index.js` (port `CALC_API_PORT`, default 7081). Zero dependencies.
- Storage today: JSON file store (`server/data/leads.json`, gitignored).
  Production: PostgreSQL per `schema.sql` (table `calculator_leads`) — the store
  interface in `leads-api.js` maps 1:1; wiring happens at hosting time.
- Tests: `node tests/leads-api.test.js` (8 checks, also wired into `tests/run-all.js`).
- NOT in scope here: hosting/deployment and the public page on
  balancebitsolutions.com (website item, admin access) — the frontend still
  stores locally until the page is hosted with this endpoint configured.
