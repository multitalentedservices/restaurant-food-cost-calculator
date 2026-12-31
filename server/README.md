# Calculator lead-capture backend
Built 2026-11-30 (fix pass) — the production attach point documented in
`docs/architecture.md` since 2026-11-23, now implemented.

- `POST /v1/calculator/leads` — validates and stores a calculator lead.
  Canonical shape mirrors the frontend store in `js/app.js`:
  `{name, business, whatsapp, estimate?}`. Also accepted: `phone` as an alias
  of `whatsapp`, `business_type` (or `businessType`), `source`, and `inputs`
  (or `calculator_inputs`) — an optional calculator-inputs snapshot, plain
  object of up to 20 scalar values.
  Responses: 201 `{ok, id, duplicate, receivedAt}` · 400 validation/invalid
  JSON · 405 wrong method · 413 body > 16 KB. `GET /health` reports the
  stored count. CORS is open (`Access-Control-Allow-Origin: *`, OPTIONS
  answered) because the page and the API live on different origins; the API
  returns no lead data, so this exposes nothing.
  Duplicate guard: a repeat POST with the same normalised WhatsApp number is
  stored but flagged `duplicate: true` in the response, so follow-up can skip
  re-contacting.
- Run: `node server/index.js` (port `CALC_API_PORT`, default 7081). Zero
  dependencies (Node built-in `http` only — the repo's no-dependency rule).
- Storage today: append-only JSONL file store (`server/data/leads.jsonl`,
  gitignored) — one JSON record per line, field shape aligned with the
  frontend record plus board-style `business_type` / `source` / `inputs`.
  Production: PostgreSQL per `schema.sql` (table `calculator_leads`) — the
  store interface in `leads-api.js` maps 1:1; wiring happens at hosting time.
- Tests: `node tests/leads-api.test.js` (12 checks incl. a JSONL file-store
  landing + duplicate + reload check, also wired into `tests/run-all.js`).

## Wiring note — how this goes live (free tools only, no price content)

The calculator page itself is static and already live on GitHub Pages
(https://multitalentedservices.github.io/restaurant-food-cost-calculator/).
GitHub Pages cannot run server code, so this API needs a separate free Node
host — consistent with the documented architecture (Node service + PostgreSQL
production store):

1. Free host options (verify current free-tier terms at deploy time):
   - Render — free web service for the Node API + free PostgreSQL instance
     (apply `schema.sql`, swap `createJsonlStore` for a pg-backed store with
     the same interface).
   - Neon (free PostgreSQL) + Render/Railway free Node tier, same wiring.
   - A free Cloudflare Tunnel from an always-on machine is a fallback, not
     the plan of record.
2. Once the API has a public HTTPS URL: set that URL in the page's lead form
   (the `js/app.js` local store is the attach point — POST the same record
   shape there, keep localStorage as the offline fallback) and update the
   on-page disclosure, which currently truthfully says leads stay in the
   visitor's browser.
3. Re-run the Gate H live checklist against the deployed URL.

## Exact live-deploy blocker (2026-11-30)

NOT LIVE. The code runs and is tested locally only. Deploying needs a hosting
account session (Render/Neon/Railway sign-up + login) — those accounts are
Asad's to create/approve, and no such session or token exists on this VM
tonight (the only authenticated route here is `gh` as
`multitalentedservices`, which covers GitHub only, and GitHub Pages is
static-only). Until Asad opens one free host account, step 1 above cannot
run; steps 2–3 depend on it. No deployed URL exists, so no live HTTP claim
is made.
