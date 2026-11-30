# Architecture — Restaurant Food-Cost & POS Total-Cost Calculator

**Build:** Idea #1, App, Software & Tools Development Department (AICOS-174–199) · Architecture recorded at Stage 2 by AICOS-176 (Tech Lead) · This document describes the shipped sample and the documented production attach point.

## Layered structure

The app is a self-contained static web app in three strict layers. Dependencies point one way only: **UI → Engine**. The style layer is presentational only and holds no logic. Nothing in the engine knows the DOM exists; nothing in the UI does any maths.

```mermaid
flowchart TD
    subgraph Browser["Visitor's browser — everything runs client-side"]
        UI["Presentation layer<br/>index.html + css/styles.css<br/>design tokens as CSS variables"]
        APP["UI controller layer<br/>js/app.js<br/>reads inputs · validation + field errors<br/>renders the itemised bill · owns local lead store"]
        ENG["Calculation engine layer<br/>js/engine.js<br/>PURE functions — no DOM, no storage<br/>window.CalcEngine in browser · module.exports in Node"]
        LS[("localStorage<br/>balancebit_calc_leads_v1<br/>leads never leave the device")]
    end
    UI --> APP
    APP -->|validated inputs| ENG
    ENG -->|result object| APP
    APP -->|lead + estimate snapshot| LS

    subgraph Prod["Production attach point — BUILT 2026-11-30 (server/ in this repo); deployment pending hosting"]
        API["POST /v1/calculator/leads"]
        DB[("PostgreSQL<br/>calculator_leads table")]
        FU["BalanceBit demo follow-up"]
        API --> DB --> FU
    end
    APP -.->|when hosted for real| API
```

## Layer responsibilities

| Layer | Files | May do | May never do |
|---|---|---|---|
| Presentation | `index.html`, `css/styles.css` | Structure, design tokens (CSS variables), print stylesheet (isolates the bill) | Hold calculation logic or state |
| UI controller | `js/app.js` | Read/validate inputs, call the engine, render via `textContent` only (`innerHTML` count = 0), own the local lead store | Do maths (all maths is the engine's), make network calls (zero external calls) |
| Engine | `js/engine.js` | Pure calculation: food-cost gap, billing-error loss, excess-wastage loss, totals, per-branch, yearly, potential saving | Touch the DOM, storage, or the network |

## Formulas (engine)

- `spend = sales × foodCostPct / 100` (or the entered spend; `foodCostPct = spend / sales × 100`)
- `foodCostGapLoss = max(0, foodCostPct − targetPct) × sales / 100`
- `billingErrorLoss = sales × billingErrorRate(method) / 100`
- `excessWasteLoss = spend × max(0, wastePct − 4) / 100` — only waste above the well-run-kitchen floor counts, so the waste line never double-counts the food-cost gap
- `totalMonthlyLoss = foodCostGapLoss + (knownLoss ?? billingErrorLoss + excessWasteLoss)`
- `yearlyLoss = totalMonthlyLoss × 12` · `perBranch = totalMonthlyLoss / branches`
- `potentialYearlySaving = yearlyLoss × posReductionPct / 100`

Every rate is labelled in the UI as BENCHMARK (with its cited source) or ASSUMPTION (adjustable). See `BUILD-RECORD.md` Stage 0 for the benchmark table.

## Why static for the sample (recorded deviation)

The department stack standard (§2) names TypeScript/React/Next.js + Laravel/NestJS + PostgreSQL as the production target. For a Tier-1 review sample, that scaffolding would have spent the review budget on plumbing instead of the calculator itself, so AICOS-176 chose a boring-by-default static build with the backend boundary documented above. When hosted for real: the engine moves server-side **unchanged** (same formulas, tamper-proof totals), the client copy stays for instant results, and the AICOS-183 security gate + AICOS-181 §4C API pass apply before launch.

## Security posture of the sample

No server, no accounts, no secrets, no external calls (fonts and logo are self-hosted). All user/lead values render via `textContent`, so form input cannot inject markup. Lead data stays in the visitor's own `localStorage`; the page discloses this next to the form.
