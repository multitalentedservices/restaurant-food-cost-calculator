# Restaurant Food-Cost & POS Total-Cost Calculator — BalanceBit lead-magnet tool (SAMPLE)

A free calculator for restaurant owners: enter monthly sales, branches, food cost and billing method → get the monthly cost of food-cost leakage + billing errors **itemised like a restaurant bill**, with every assumption shown and adjustable. Built by the App, Software & Tools Development Department (AICOS-174–199) as its first build, 2026-11-22. Full stage-by-stage record: `BUILD-RECORD.md`. Summary: `BUILD-REPORT.md`.

**Status: QA-done (AICOS-181 written PASS). Hosted on GitHub Pages 2026-11-23; Gate H (Asad's review, delegated to Muse 2026-11-23) — live verification below.**

**Live demo:** https://multitalentedservices.github.io/restaurant-food-cost-calculator/

## Run it
Open `index.html` in any browser, or serve the folder: `python3 -m http.server` in this directory. No build step, no dependencies, no network needed (fonts and logo are local).

## Files
| File | Role |
|---|---|
| `index.html` | The page (calculator + bill + POS comparison + lead form) |
| `css/styles.css` | Design tokens (CSS variables) + all styling; print stylesheet isolates the bill |
| `js/engine.js` | **Calculation engine (AICOS-178)** — pure functions; loads in browser (`window.CalcEngine`) and Node (`module.exports`) |
| `js/app.js` | UI controller (AICOS-177) — validation display, rendering, local lead store. No maths here |
| `assets/` | BalanceBit logo (white on dark only) + self-hosted variable fonts (Fraunces, Public Sans — latin, OFL) |
| `screenshots/` | Full-page desktop + mobile captures (form and result states) |

## Screenshots (full-page)
| Desktop — form | Desktop — result | Phone — form | Phone — result |
|---|---|---|---|
| [screenshots/desktop-form.png](screenshots/desktop-form.png) | [screenshots/desktop-result.png](screenshots/desktop-result.png) | [screenshots/mobile-form.png](screenshots/mobile-form.png) | [screenshots/mobile-result.png](screenshots/mobile-result.png) |

Live captures from the hosted page are added at Gate H as `screenshots/live-*.png`.

## The maths (all assumptions labelled in the UI)
- Food-cost gap = max(0, your food-cost % − target %) × sales. Target default **31% — BENCHMARK** (healthy band 28–35%: 7shifts restaurant metrics guide).
- Billing errors = rate × sales. Rate default by method (manual 2.0% / basic 0.8% / none 3.0%) — **ASSUMPTION**, adjustable.
- Excess wastage = ingredient spend × max(0, your wastage % − 4%). Waste default **5%** inside the cited **4–10%** kitchen-waste range (Champions 12.3 / ReFED data); only waste above the 4% well-run floor counts, so the waste line never double-counts the food-cost gap.
- If the owner enters a **known loss**, it replaces the billing + wastage lines in full ("your figure").
- Yearly = monthly × 12 · per-branch = monthly ÷ branches · potential saving = yearly × POS-reduction % (default 40% — **ASSUMPTION**, "not a promise").
- **No POS price appears anywhere (R5).** The POS link `https://pos.balancebitsolutions.com` appears exactly once (closing CTA).

## Lead capture — sample behaviour
Submissions are stored **only in the browser's localStorage** (`balancebit_calc_leads_v1`) with the estimate snapshot attached. Nothing is sent anywhere; the page says so next to the form.

## Where a real backend attaches (production step, not built)
1. Lead form → `POST /v1/calculator/leads` `{ name, business, whatsapp, inputs, result }` → PostgreSQL table `calculator_leads (id, name, business, whatsapp, inputs jsonb, result jsonb, created_at)` → BalanceBit demo follow-up.
2. Engine moves server-side unchanged (same formulas, tamper-proof totals); the client copy stays for instant results.
3. Per the department stack standard (§2): Next.js frontend + Laravel API when hosted for real; AICOS-183 security gate + AICOS-181 re-verification (incl. the §4C API pass and cross-user tests) before launch; Core Web Vitals budgets measured on the hosted page.

## Verification
AICOS-181 §4 A–H pass: **PASS (QA-done)** — see `BUILD-RECORD.md` Stage 5 for the itemised pass, the one P1 found→fixed→re-verified, and what is honestly untested (physical devices, other browsers, field CWV — no hosting in scope).

## Testing

Automated suites live in `tests/` and run against the exact shipped code:
`node tests/engine.test.js` (79 engine tests, zero dependencies) and, after a
one-time `cd tests && npm install` (jsdom, dev-only), `node tests/run-all.js`
(108 tests total). Latest results: **108/108 PASS (2026-11-26)** — see
`TEST-REPORT.md`. The product itself has zero runtime dependencies.
