# BUILD RECORD — Restaurant Food-Cost & POS Total-Cost Calculator
**Department:** App, Software & Tools Development (AICOS-174–199) · **First build of the department**
**Ordered by:** Asad Ali, 2026-11-22 ~4:05 pm PKT — "Sirf pehla banao, main dekhta hon ke pehla department kaisa kaam kerta ha."
**Source idea:** Idea Pipeline v1, entry #1 — Restaurant Food-Cost & POS Total-Cost Calculator (BalanceBit lead magnet).
**Standards applied:** Department Specs §2 (stack), §3 (design-first gates), §4 (Verification Standard — A–H pass), §5 (demo workflow, n/a — internal sample); Development Workflow & Roles Standard (gates discipline); Industry Theme & Design Standard §3 (Restaurant & Food) + §0 (five decisions) + §0.1 (budgets).
**Status key (Specs §4):** Dev-done / QA-done / Client-done. Only a written AICOS-181 PASS moves this build forward.

---

## STAGE 0 — BRIEF · Owner: AICOS-175 (Product Manager & Analyst, Products)

**User.** A restaurant owner (Pakistan, 1–10 branches) who bills manually or on basic software and has never seen the monthly cost of food-cost leakage + billing errors as one number.

**One conversion goal.** Owner enters their numbers → sees an itemised monthly loss estimate → leaves name / business / WhatsApp for a BalanceBit POS demo. Result is shown BEFORE the lead form (pipeline rule: result before email).

**Inputs (all labelled in the UI):**
| # | Input | Type | Notes |
|---|---|---|---|
| 1 | Monthly sales, all branches (PKR) | number, required | Must be > 0 |
| 2 | Number of branches | integer, required | 1–200; drives the per-branch view |
| 3 | Ingredient cost — by food-cost % **or** by monthly ingredient spend (PKR) | toggle + number, required | Spend mode derives the % |
| 4 | Current billing method | select: Manual (paper/handwritten) · Basic software · None (no fixed billing) | Sets the default billing-error assumption |
| 5 | Staff working on billing | integer, required | Shown in the "your setup" panel; context figure, not a cost input in v1 (stated openly in the methodology note) |
| 6 | Known monthly loss from billing errors + wastage (PKR) | number, optional | If given, it **replaces** the assumption-based billing + wastage lines and is labelled "your figure" |

**Outputs:**
1. Itemised monthly loss, presented as a restaurant bill: (a) food-cost gap loss, (b) billing-error loss, (c) excess-wastage loss — or the owner's own known figure in place of (b)+(c).
2. Total monthly loss + yearly loss (× 12) = **the yearly cost of the current setup** (cost-of-problem side only).
3. Per-branch monthly average.
4. "What a modern POS changes" — the 8 published BalanceBit POS features only, each tied to a loss line; plus an adjustable loss-reduction planning assumption → potential yearly saving. **No POS price is quoted anywhere (R5).** The POS link https://pos.balancebitsolutions.com appears exactly once, in the closing CTA.
5. Lead-capture form (name, business, WhatsApp) — submissions stored **locally only** (browser localStorage); nothing is sent anywhere; the UI says so.

**Formulas (engine module, `js/engine.js` — pure functions, unit-testable):**
- `spend = sales × foodCostPct / 100` (or the entered spend; `foodCostPct = spend / sales × 100`)
- `foodCostGapLoss = max(0, foodCostPct − targetPct) × sales / 100`
- `billingErrorLoss = sales × billingErrorRate(method) / 100`
- `excessWasteLoss = spend × max(0, wastePct − 4) / 100` — only waste **above** the well-run-kitchen floor counts, so the waste line never double-counts the food-cost gap (benchmark kitchens sit inside the same 4–10% range; the target-% gap already assumes a normal kitchen).
- `totalMonthlyLoss = foodCostGapLoss + (knownLoss ?? billingErrorLoss + excessWasteLoss)`
- `yearlyLoss = totalMonthlyLoss × 12` · `perBranch = totalMonthlyLoss / branches`
- `potentialYearlySaving = yearlyLoss × posReductionPct / 100`

**Benchmarks & assumptions — every number in the UI carries one of these labels:**
| Figure | Default | Label | Source / basis |
|---|---|---|---|
| Target food-cost % | 31% (adjustable) | BENCHMARK | Healthy restaurant food cost is widely cited at **28–35%** of sales — 7shifts, "Restaurant Metrics" (https://www.7shifts.com/blog/restaurant-metrics/); corroborated by Lithos POS food-cost guide (28–35%). 31% = mid-band default. |
| Kitchen waste, % of food purchased | 5% (adjustable) | BENCHMARK range + ASSUMPTION default | Commercial kitchens waste **4–10% of food purchased** before it reaches a guest — Champions 12.3 / ReFED data compiled at https://www.duck-hub.com/blog/restaurant-food-waste-statistics. Default 5% is the user's adjustable planning figure inside that cited range. The 4% floor in the formula is the low end of the same range. |
| Billing-error rate — manual | 2.0% of sales (adjustable) | **ASSUMPTION** | No citable published rate found in the Stage-0 research pass; presented in the UI as an adjustable planning assumption, never as a statistic. |
| Billing-error rate — basic software | 0.8% of sales (adjustable) | **ASSUMPTION** | Same as above. |
| Billing-error rate — none | 3.0% of sales (adjustable) | **ASSUMPTION** | Same as above. |
| Loss reduction with a modern POS | 40% (adjustable) | **ASSUMPTION** | Planning assumption only, labelled "not a promise" in the UI. No recovery figure is presented as fact. |

**Acceptance criteria (Given/When/Then, per Specs §4 pre-condition) — abridged; full set verified at Stage 5:**
- Given a valid form, When the owner taps "Calculate my loss", Then the itemised result renders with every assumption visible and labelled ESTIMATE.
- Given an empty or invalid required field, When Calculate is tapped, Then a field-level error appears under that field and no result renders.
- Given food cost at or below the target %, Then the food-cost gap line reads PKR 0 with an explanatory note (never a negative loss).
- Given a known-loss figure, Then lines (b)+(c) are replaced by that single figure, labelled "your figure".
- Given the lead form submitted with valid name/business/WhatsApp, Then a success state shows and the record exists in local storage only.
- Given a phone viewport (360–390 px), Then there is no horizontal scroll and every control is ≥ 44 px tall.

**Scope out (v1 sample):** no server, no accounts, no email/WhatsApp sending, no POS price, no hosting. Attach points for a real backend are documented at Stage 2.

**Stage 0 result: BRIEF FILED — passes to Stage 1.** Recorded 2026-11-22.

---

## STAGE 1 — DESIGN GATE · Design production: AICOS-129 · Sign-off: AICOS-112 (§0 five decisions)

**§0.1 Screenshot-test idea (the one visual idea that belongs only to this industry):** the result is an **itemised restaurant bill** — "Your monthly leakage, itemised like a bill" — with menu-style typography: Fraunces display numerals and a clean right-aligned price column (Theme Standard §3.3: "a menu is a data table wearing nice clothes"). Cover the logo and this still reads as a restaurant artefact, not a SaaS dashboard. No card-grid hero, no gradient blob (Theme Standard §A1.2/A1.3 bans respected).

**§0.2 First-screen job (phone):** the owner sees the BalanceBit logo, one line — what manual billing and food-cost leakage cost them each month — and the first input fields with the single primary action **"Calculate my loss"**. Nothing else competes on the first screen.

**§0.3 Real-content inventory:** BalanceBit logo (real, supplied: `assets/balancebit-logo.png`, white text — dark surfaces only) · the 8 published BalanceBit POS features (real, from the published gig list) · cited benchmarks (7shifts; Champions 12.3/ReFED compilation) · one pre-loaded sample restaurant, labelled **SAMPLE** wherever it appears. No photography is needed (this is a tool, not a brochure); no invented clients, testimonials, ratings or statistics — Theme Standard standing bans apply in full.

**§0.4 Palette + type (Theme Standard §3.2/§3.3, reconciled with BalanceBit brand):** Restaurant **premium skin** — warm charcoal `#211D19` base, cream `#FAF6EF` surface/text, ember `#C4502B` accent. This satisfies the BalanceBit brand rule (dark background, white logo) with no deviation: the brand's dark identity and the restaurant premium skin are the same charcoal family. Type pairing per §3.3: **Fraunces** (display) + **Public Sans** (text/UI), figures tabular. CSS variables only; no one-off hex values in components (§A2.1).

**§0.5 Trust-element list (Theme Standard §3.6, adapted to a tool):** every output figure shows its formula inputs · every benchmark carries its source next to the number · every assumption is labelled ASSUMPTION and is adjustable in the open · a methodology note states what the tool does **not** count (incl. the staff-count honesty note) · privacy line at the lead form: demo stores data locally, nothing is sent · no price for POS anywhere (R5) · POS link exactly once.

**Layout (mobile-first, 360 px designed first):** header (logo) → one-line promise → calculator card (inputs in the owner's decision order: sales → branches → ingredient cost → billing method → billing staff → known loss (optional) → assumptions drawer) → primary action → result "bill" (hidden until calculated) → "what a modern POS changes" → lead form → footer (methodology + sources). Desktop: two-column (inputs left, sticky bill right).

**Every UI state drawn (Specs §3.2):** default (empty form + "Load a sample restaurant" option) · field error (message under the field, ember border) · calculating (button shows "Calculating…", disabled, ~400 ms) · result (bill + comparison + lead form) · lead success (confirmation panel replaces the form) · lead error (field-level) · known-loss active (assumption lines collapse into the owner's figure, visibly labelled).

**Stage 1 result: §0 SIGNED — GATE PASSED. No code existed before this record.** Recorded 2026-11-22.

---

## STAGE 2 — ARCHITECTURE · Owner: AICOS-176 (Tech Lead / Solution Architect)

**Decision:** self-contained static web app for this Tier-1 sample (explicitly permitted for a sample build). The §2 product stack (TypeScript/React/Next.js + Laravel/NestJS API + PostgreSQL) is the production target when this tool is hosted for real; building it for a review sample would spend Asad's time on scaffolding instead of on the calculator itself. Deviation recorded here, per §7 "wrong/fashionable stack" prevention: boring-by-default, chosen by fit.

**Module separation (the "backend logic" boundary):**
- `js/engine.js` — the calculation engine: pure functions, no DOM, no storage. Loads in the browser as `window.CalcEngine` and in Node via `module.exports` so Stage 4 can unit-test the exact shipped code.
- `js/app.js` — UI controller only: reads inputs, calls the engine, renders the bill, owns validation + states, owns the local lead store (`localStorage` key `balancebit_calc_leads_v1`).
- `css/styles.css` — design tokens as CSS variables (the code-side of the §3 token contract).

**Where a real backend attaches (documented, not built):** lead form → `POST /v1/calculator/leads` (name, business, whatsapp, inputs snapshot, result snapshot) → PostgreSQL `calculator_leads` table → BalanceBit demo-booking follow-up. Engine moves server-side unchanged (same formulas) for tamper-proofing; the client copy stays for instant results. API contract sketch is in README.md.

**Stage 2 result: ARCHITECTURE RECORDED — passes to Stage 3.** Recorded 2026-11-22.

---

## STAGE 3 — BUILD · AICOS-177 (frontend) + AICOS-178 (calculation engine)

Built in `~/workspace/appdev-builds/restaurant-food-cost-calculator/`: `index.html` · `css/styles.css` (design tokens as CSS variables) · `js/engine.js` (pure calculation module — browser + Node) · `js/app.js` (UI controller; no maths, no external calls) · `assets/` (BalanceBit logo; self-hosted variable fonts). Real working calculator: every input, toggle, assumption field, button and the lead form are functional; there are no placeholder controls.
**Stage 3 result: DEV-DONE** (developer's own claim — not a status until QA + Verification, per §4).

---

## STAGE 4 — QA · Owner: AICOS-180 (independent of the build)

**Engine tests (Node, running the exact shipped `js/engine.js`) — 32/32 PASS**, including two hand-computed worked examples:
- *Example 1 (the sample restaurant):* sales PKR 2,400,000 · 2 branches · food cost 38% · manual · target 31% · waste 5% · POS-reduction 40% → spend 912,000 · gap **168,000** · billing **48,000** · excess waste **9,120** · **total PKR 225,120/mo · PKR 2,701,440/yr · per branch 112,560 · potential saving 1,080,576**. Engine matched every hand figure.
- *Example 2 (spend mode + known loss):* sales 1,000,000 · spend 340,000 (→34%) · known loss 25,000 → gap 30,000 · known figure replaces billing+waste · **total PKR 55,000/mo · 660,000/yr · saving 330,000**. Matched.
- Validation paths (9): empty/zero sales, branches 0 and 2.5, food-cost 0, spend >95% of sales, known loss > sales, invalid method, out-of-range assumption — all rejected with the correct field error. Edge floors: gap and excess-waste never go negative. PKR formatting verified in lakh/crore grouping (2,25,120 · 27,01,440 · 1,00,000).

**Browser functional pass, round 1 — 23 PASS / 2 FAIL:**
- **FAIL 1 (P1, real bug):** with a known-loss figure entered, the billing/wastage rows stayed visible next to the "your figure" row — `.bill-line { display:flex }` in CSS overrode the `hidden` attribute. The total was correct; the *display* contradicted the tool's own "replaces, never mixed" promise.
- **FAIL 2 (environment + design):** Google Fonts was unreachable from the test browser (tunnel failure) — the page fell back to Georgia/system fonts. A lead-magnet that depends on a third-party CDN for its identity is fragile by design.

**FIX LOOP (recorded per §4):** returned to Stage 3. AICOS-177: (1) global rule `[hidden] { display: none !important; }` added to styles.css; (2) fonts self-hosted — Fraunces + Public Sans variable woff2 (latin, OFL) in `assets/fonts/` with `@font-face`; Google Fonts links removed → **the build now makes zero external calls**. Re-verification followed in full.

**Browser functional pass, round 2 — 25/25 PASS, 0 JS errors:** page load + logo · POS anchor count in page = **1** · empty submit → field errors, result stays hidden · sample → monthly **PKR 2,25,120** / yearly **PKR 27,01,440** / gap **PKR 1,68,000** on screen · SAMPLE label visible · assumption live-update (reduction 50% → saving **PKR 13,50,720**) · known-loss path (rows swap correctly; total **PKR 2,28,000**) · lead form: invalid WhatsApp rejected, valid number normalised to +92… and stored as exactly 1 local record · "add another" restores the form · mobile 390 px: no horizontal overflow, primary button 52 px tall, totals match desktop.
**Supplementary pass — 6/7, artefact resolved:** spend-mode through the real UI (total **PKR 41,400** = 30,000 + 8,000 + 3,400 — matches hand maths) · billing-method change syncs the rate assumption (0.8) · 360 px with result: no overflow. The one FAIL (first-Tab focus) was a measurement artefact: prior clicks had left focus on an id-less control; a clean re-test shows correct order (sales → branches → billing staff → mode radios) and a solid 3 px focus outline. **Keyboard: PASS on re-test, artefact recorded.**
**Stage 4 result: QA-DONE claimed by AICOS-180 — passes to Stage 5.**

---

## STAGE 5 — VERIFICATION · Owner: AICOS-181 · The §4 A–H pass, in writing

**A. Developer self-test record — PASS.** Filed before QA (Stages 3–4): main flow end-to-end, required-field validation with field-level errors, calculating state on the async action, result empty-state (nothing renders before a valid calculation), mobile layout checked, known issues documented (the two round-1 FAILs above — found by QA, fixed, re-verified; none open).
**B. Page-by-page / button-by-button — PASS.** One page; every control clicked in the browser passes: 6 calculator inputs, cost-mode toggle (both modes through the real UI), billing-method select, 4 assumption inputs (live re-render verified), assumptions drawer, Calculate, Load-sample, Print (opens the print path; print CSS isolates the bill), POS CTA (the page's single POS link), lead form (valid / invalid / success / add-another), double-submit impossible after success (form replaced by the success panel). Forms tested valid, invalid, empty and boundary (spend >95% of sales; known loss > sales; fractional branches).
**C. Backend / API — NOT APPLICABLE, stated plainly.** The sample has no server by design (Stage 2). The local lead store was written and read back (exactly 1 record, normalised number, estimate snapshot attached). No cross-user access exists to test — there are no accounts and no data leaves the browser. The production attach point (`POST /v1/calculator/leads` → PostgreSQL) is documented in README.md and is where C applies in full.
**D. Edge, device & responsive — PASS with stated limits.** Rendered and measured at 1440 px, 390 px and 360 px (Chromium): no horizontal overflow anywhere, totals identical across viewports, targets ≥44 px. Offline-after-load: the build makes **zero external calls** (URL inventory: only the POS link and the two source citations, both as references) so nothing breaks offline. **Untested, reported as untested:** physical devices, Safari/Firefox/Edge, older Android — no device lab exists yet; headless Chromium only.
**E. Performance — PASS on weight, field budgets UNTESTED.** Total build weight **123,495 bytes** including fonts and logo; zero frameworks; no layout shift sources (logo has fixed dimensions; result column is reserved by layout). Core Web Vitals are field measures on a hosted page — this sample is deliberately not hosted, so LCP/INP/CLS are **not claimed**; the weight and structure give no reason to expect a breach, and the budget must be measured at hosting time (Gate 7 territory).
**F. Security — PASS for the sample's surface.** No server, no secrets, no credentials, no external calls. All owner/lead values are rendered via `textContent` only — `innerHTML` count in app.js is **0** — so form input cannot inject markup. localStorage content stays on the visitor's own device. OWASP items that need a backend (auth, rate limits, headers) attach at the documented production step, with AICOS-183's gate.
**G. Definition of Done — PASS.** Code passed an independent read + two test suites · unit (32) + browser (25 + supplementary) tests pass · Stage-0 acceptance criteria each map to a named QA check above · built-vs-design visual check done from the full-page screenshots against the Stage-1 record (bill/receipt idea, charcoal + cream + ember, Fraunces/Public Sans, price column tabular — matches) · no open P0/P1 (the one P1 was fixed and re-verified) · docs: README.md + this record · staging deploy: **not applicable — out of scope by Asad's order (sample, no hosting)** · analytics: not applicable to a sample · accessibility basics: every field labelled, focus outlines solid 3 px, logical tab order, primary targets ≥44 px, error text ≈7:1 on charcoal, ember display figures are large text (≥3:1 met).
**H. UAT gate — OPEN, by design.** The client for this sample is Asad himself. His review is the UAT; it has not happened yet, so Client-done is **not** claimed.

**Compliance cross-checks (181's own):** POS price — searched the full build: **no POS price anywhere** (R5 held); the only price-adjacent sentence states that no price is quoted. POS link — **exactly 1** in the page (closing CTA). BalanceBit features named — only the 8 published ones. Statistics — only the two cited benchmarks, each with its source on the page; every other rate is labelled ASSUMPTION in the UI. Branding — white logo on charcoal only; no MTS marks anywhere. Lead data — local only, and the UI says so.

### AICOS-181 VERDICT — verbatim
> **PASS — QA-done.** The build passed the §4 A–H verification pass (items C and the field half of E recorded as not-applicable/untested for a non-hosted sample, in the open). One P1 defect was found by QA, fixed, and re-verified inside this pass. **This sample is NOT "complete": under §4 the only status it may carry is QA-done. Client-done — and therefore "complete" — requires Asad's own review (Gate H), which is now requested.** Nothing in this verdict covers hosting, a live backend, or physical-device rendering; those are untested, not passed.

**Stage 5 result: PASS (QA-done) — passes to Stage 6 delivery pack. Client-done pending Asad.**

---

## STAGE 6 — GATE H · Delegated self-pass by Muse (Asad's order, 2026-11-23)

**Delegation:** Asad Ali, 2026-11-23 ~11:39 am PKT — "Tum khud Netlify par laga kar khud manually check kiya karna, aur khud hi pass bhi — aur repository mein save bhi." Gate H for this build was delegated: Muse deploys, manually checks the LIVE site himself, passes it himself, and saves it to its repo. AICOS-181's Stage-5 PASS stands underneath.

**Route (facts, as they happened):** The first Gate H execution was blocked at deploy (no Netlify route from the VM). A Netlify Drop deploy then went live (https://thriving-dragon-a707fa.netlify.app, Deploy ID 6922fbce7dbfbc0e7daa15ca, 2026-11-23 11:42 am PKT) but unclaimed Drop sites are password-gated ("Password protected site" — the calculator was not viewable) and the Drop page warned the unclaimed site expires in 1 hour; claiming it needed a Netlify login step from Asad, which his order excludes. **Final route: GitHub Pages** — the repo was required for Gate H anyway, gh is authenticated as `multitalentedservices`, and Pages needed nothing from Asad.

**Repository:** https://github.com/multitalentedservices/restaurant-food-cost-calculator (PUBLIC — free demo/lead-magnet; Repository Rule's public-for-demo clause; Pages on a free account requires a public repo). Complete per the Repository Rule + Build Quality Standard: full source, README with screenshots section, BUILD-REPORT.md, this record, `docs/architecture.md` (layered structure + diagram), `screenshots/` incl. live captures.
**Live URL (confirmed from the Pages API, not assumed):** https://multitalentedservices.github.io/restaurant-food-cost-calculator/

**Manual live verification — driven on the LIVE Pages URL with the house screenshot engine (Playwright/Chromium), 2026-11-23:**

| # | Test case (inputs entered on the live page) | Expected (hand-computed independently) | Got (live) | Result |
|---|---|---|---|---|
| 1 | Sales 2,400,000 · 2 branches · food-cost 38% (pct mode) · manual · target 31 · waste 5 · billing 2.0 · POS-reduction 40 | spend 9,12,000 · gap 1,68,000 · billing 48,000 · waste 9,120 · **total 2,25,120/mo · 27,01,440/yr** · per branch 1,12,560 · saving 10,80,576 | gap PKR 1,68,000 · billing PKR 48,000 · waste PKR 9,120 · total PKR 2,25,120 · per branch PKR 1,12,560 · year PKR 27,01,440 · saving PKR 10,80,576 | **PASS — every line** |
| 2 | Sales 1,000,000 · 1 branch · spend mode 3,40,000 (→34%) · known loss 25,000 · POS-reduction 50 | gap 30,000 · known figure replaces billing+waste · **total 55,000/mo · 6,60,000/yr** · saving 3,30,000 | gap PKR 30,000 · known PKR 25,000 · total PKR 55,000 · per branch PKR 55,000 · year PKR 6,60,000 · saving PKR 3,30,000 | **PASS — every line** |
| 3 | Sales 7,50,000 · 3 branches · food-cost 29% (below target) · basic · waste 6 · billing 0.8 · POS-reduction 40 | gap **0** (floor) · billing 6,000 · waste 4,350 · total 10,350/mo · 1,24,200/yr · per branch 3,450 · saving 49,680 | gap PKR 0 · billing PKR 6,000 · waste PKR 4,350 · total PKR 10,350 · per branch PKR 3,450 · year PKR 1,24,200 · saving PKR 49,680 | **PASS — every line** |

**Edge cases (live):** empty submit → field-level error, result stays hidden — PASS · zero sales → rejected with field error — PASS · sales above the engine's designed sanity cap (99,999,999,999 > PKR 10 billion cap in `engine.js`) → graceful field error "That figure looks too large — check for an extra zero.", no crash — PASS (designed behaviour; the first Gate H edge test used an over-cap figure and was corrected, not the build) · just under the cap (sales 9,999,999,999 · 200 branches · food-cost 90%) → total PKR 6,73,99,99,999 · year PKR 80,87,99,99,992, matching hand maths — PASS · no NaN / Infinity / undefined text anywhere; zero page errors.

**External calls (live):** all 42 network requests recorded during the full desktop pass — **zero third-party origins**; every resource (fonts, logo, CSS, JS) served from the Pages origin. Self-hosting confirmed live.

**Responsive (live):** phone viewport (390 px) sample run reproduces the desktop totals exactly (2,25,120) with **no horizontal overflow**.

**Live screenshots filed:** `screenshots/live-desktop-form.png` · `screenshots/live-desktop-result.png` · `screenshots/live-mobile-form.png` · `screenshots/live-mobile-result.png` (full-page, from the live URL; the desktop result was also read back visually — bill layout, figures and the single POS CTA render as designed).

**Honest limits of this pass:** verified in headless Chromium only (the house engine) — physical devices and Safari/Firefox/Edge remain untested, as recorded at Stage 5; field Core Web Vitals on the hosted page were not measured in this pass. The lead form still stores locally only (the documented production backend attach point is not built) — the page discloses this next to the form.

### GATE H VERDICT
> **GATE H — PASS** (delegated by Asad 2026-11-23; deploy + manual live check + self-pass by Muse). The build is live on GitHub Pages and saved in its own repo with complete files and docs. Status moves from QA-done to **Client-done** under the delegation. Per the approved Build Plan, this PASS is the unlock: **Phase-1 builds are now UNLOCKED.**

**Stage 6 result: GATE H PASS — build complete and live. Recorded 2026-11-23.**

---
**ADDENDUM — 2026-11-25 (mistake hunt, finding F-B12):** the test-pass claims in this record (engine tests 32/32 · browser functional pass 25/25) rest on this prose record + the screenshots; the test scripts themselves were never committed to the repo, so the passes are NOT re-runnable from the repo as it stands. The claims are not withdrawn — they are marked UNVERIFIED-BY-RERUN until the test scripts are committed. Owning line (Development, AICOS-005/174) to commit the scripts or re-run and file them; until then no one should cite the 32/32 or 25/25 figures as independently verified.
