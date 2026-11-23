# BUILD REPORT — App, Software & Tools Development Department, First Build
**Build:** Idea #1 — Restaurant Food-Cost & POS Total-Cost Calculator (BalanceBit lead-magnet web tool, SAMPLE)
**Ordered by:** Asad Ali, 2026-11-22 ~4:05 pm PKT · **Built:** 2026-11-22 · **Location:** `~/workspace/appdev-builds/restaurant-food-cost-calculator/`
**Full record:** `BUILD-RECORD.md` in the build folder (every stage, every check, every number).

## Stage by stage — who did what, and the gate result

| Stage | Agent | What it did | Gate result |
|---|---|---|---|
| 0 — Brief | **AICOS-175** Product Manager & Analyst | One-page brief: user, 6 inputs, itemised-bill output, formulas, scope limits. Benchmarks researched and cited (food-cost band 28–35% — 7shifts; kitchen waste 4–10% — Champions 12.3/ReFED). Rates with no citable source (billing errors, POS loss-reduction) declared **ASSUMPTION** up front. Acceptance criteria written in Given/When/Then form before any code. | Brief filed |
| 1 — Design gate | **AICOS-129** design production · **AICOS-112** §0 sign-off | The five §0 decisions signed: signature idea = the result as an **itemised restaurant bill** (menu typography, aligned price column); first-screen job = start entering numbers; real-content inventory (real logo, 8 published POS features, cited benchmarks, one labelled SAMPLE restaurant); palette/type from the Restaurant premium skin (charcoal `#211D19`, cream `#FAF6EF`, ember `#C4502B`; Fraunces + Public Sans) — which also satisfies BalanceBit's dark-brand rule with no deviation; trust list (formulas shown, sources next to numbers, assumptions adjustable, privacy line). Every UI state specified. | **§0 SIGNED — no code existed before this gate** |
| 2 — Architecture | **AICOS-176** Tech Lead / Architect | Self-contained static app for the sample (deviation from the §2 product stack recorded with its reason); strict module split — pure calculation engine vs UI controller vs token CSS; production backend attach point documented (`POST /v1/calculator/leads` → PostgreSQL). | Architecture recorded |
| 3 — Build | **AICOS-177** frontend · **AICOS-178** engine | Working calculator: all inputs, both ingredient-cost modes, assumptions drawer (live re-render), the bill, POS comparison (8 published features only, **no POS price**, POS link exactly once), lead form storing **locally only**. Zero placeholder controls. | Dev-done (builder's claim only) |
| 4 — QA | **AICOS-180** QA Engineer | Engine tests in Node on the shipped code: **32/32 PASS**, incl. two hand-computed examples (sample restaurant: **PKR 2,25,120/mo · 27,01,440/yr** — engine matched every hand figure). Browser pass round 1: **23 PASS / 2 FAIL** (below). Fixes looped back to Stage 3, then round 2: **25/25 PASS, 0 JS errors** + supplementary 6/7 with the 7th resolved as a test artefact on re-test (keyboard order + focus outline verified). | QA-done claimed |
| 5 — Verification | **AICOS-181** Verification Agent | The §4 A–H pass, in writing (full text in BUILD-RECORD Stage 5). Compliance cross-checks: no POS price anywhere · POS link count = 1 · only published features · only cited statistics · local-only lead data. | **PASS (QA-done)** — verdict below |
| 6 — Delivery pack | AICOS-174 (Manager) | This report + full-page screenshots (desktop/mobile, form + result) in `screenshots/` + Drive filing + admin log. | This file |

## The fix loop (the department working as designed)
QA round 1 caught a **real P1**: with a known-loss figure entered, the billing/wastage rows stayed visible beside the "your figure" row — a CSS `display:flex` was overriding the `hidden` attribute, so the page contradicted its own "replaces, never mixed" promise (the totals were correct; the display was wrong). Second find: the design depended on Google Fonts CDN, unreachable in the test browser. Both went back to Stage 3: a global `[hidden]` rule, and fonts self-hosted as local variable woff2 — **the finished build makes zero external calls**. Round 2 re-verified everything: 25/25.

## AICOS-181 verdict (verbatim)
> **PASS — QA-done.** The build passed the §4 A–H verification pass (items C and the field half of E recorded as not-applicable/untested for a non-hosted sample, in the open). One P1 defect was found by QA, fixed, and re-verified inside this pass. **This sample is NOT "complete": under §4 the only status it may carry is QA-done. Client-done — and therefore "complete" — requires Asad's own review (Gate H), which is now requested.** Nothing in this verdict covers hosting, a live backend, or physical-device rendering; those are untested, not passed.

## Honest limits of this sample
- **Not hosted, not published, no GitHub push, nothing sent** — by the order's scope. It runs from the local folder.
- **No real backend**: leads live in the visitor's browser localStorage (the page discloses this). The production attach point is documented, not built.
- **Rendered/tested only in headless Chromium** at 1440/390/360 px. Physical devices, Safari/Firefox/Edge and field Core Web Vitals are **untested, not passed** — they belong to the hosting step.
- Billing-error and POS-reduction percentages are **labelled assumptions**, not statistics — no citable published rate exists; the tool says so on its face and lets the owner change them.
- Staff-on-billing is context in v1, deliberately not monetised (wages vary too much to assume honestly) — stated in the tool's own methodology note.

## Screenshots
`screenshots/desktop-form.png` · `screenshots/desktop-result.png` · `screenshots/mobile-form.png` · `screenshots/mobile-result.png` (full-page, captured with the house screenshot engine's Chromium).

*Filed per the DRIVE SAVE RULE: Drive "Muse" → BalanceBit Solutions + Master Index entry (see admin log, 2026-11-22).*
