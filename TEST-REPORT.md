# TEST REPORT — Re-runnable verification of the calculator's test claims

**Date:** 2026-11-26 · **Run by:** Muse (fix task, Asad's 2026-11-26 fix-all order, Phase 1)
**Subject:** the BUILD-RECORD.md claims "Engine tests 32/32 PASS" and "Browser functional pass 25/25 PASS", which the 2026-11-25 mistake-hunt addendum (finding F-B12) marked **UNVERIFIED-BY-RERUN** because no test scripts existed in this repo.

## What was done

Real automated test suites were written against the shipped code and committed in `tests/`:

| Suite | File | Harness | Tests | Result |
|---|---|---|---|---|
| Engine (pure calculation logic) | `tests/engine.test.js` | Node, zero dependencies, loads the exact shipped `js/engine.js` | **79** | **79 PASS / 0 FAIL** |
| UI functional (real page) | `tests/ui.test.js` | jsdom loading the real `index.html` + `js/engine.js` + `js/app.js`, driving forms, toggles and the lead store | **29** | **29 PASS / 0 FAIL** |
| **Combined** | `tests/run-all.js` | | **108** | **108 PASS / 0 FAIL** |

Reproduce: `node tests/engine.test.js` · `cd tests && npm install` (one-time, jsdom) then `node tests/run-all.js`.

## Coverage vs the original claims

- **Both hand-computed worked examples from the record reproduce exactly** (sample restaurant: spend 912,000 · gap 168,000 · billing 48,000 · excess waste 9,120 · total **PKR 225,120/mo · 2,701,440/yr** · per-branch 112,560 · saving 1,080,576; spend-mode + known-loss example: total 55,000/mo · 660,000/yr · saving 330,000).
- **Every supplementary figure in the record reproduces**: spend-mode UI total 41,400 · known-loss total 228,000 · live-update saving at 50% reduction 1,350,720.
- Validation: all 9 invalid-input paths named in the record, plus 16 more boundary/edge paths (25 rejection tests) and 10 boundary-acceptance tests — field-level errors verified.
- Edge floors verified: food-cost gap and excess waste never go negative; waste floor 4% honoured; `knownLoss = 0` counts as a used figure; blank known loss behaves as unused.
- Formatting verified: PKR lakh/crore grouping (2,25,120 · 27,01,440 · 1,00,000 · 1,00,00,000), rounding (100.4→100, 100.5→101), negatives, percent 1-dp rounding with trailing `.0` stripped.
- UI: empty-submit errors with result hidden · exactly 1 POS anchor · assumption defaults · cost-mode toggle · billing-method rate sync (2.0 / 0.8 / 3.0) · known-loss row swap — **the round-1 P1 regression (billing/wastage rows visible beside the known-loss row) is now a permanent automated regression test** · lead form: invalid WhatsApp rejected and nothing stored, valid numbers normalised (`0300 1234567` and `923001234567` → `+923001234567`), exactly-one-record storage, success panel, "add another" restore · app.js contains zero `innerHTML` · no network APIs in engine/app code (URLs in engine.js are source citations in comments only).

## Honest limits of this rerun

- The new counts (**79 + 29 = 108**) are the true, re-runnable counts. They supersede — they do not "confirm the arithmetic of" — the historical 32/32 and 25/25 figures, whose original scripts were never saved and cannot be re-run. The behaviours those figures described are now covered by the committed suites above.
- jsdom has no layout engine: the record's pixel claims (no horizontal overflow at 390/360 px, 52 px button height, totals identical across viewports) are **not** re-tested here; they remain screenshot-evidence claims (screenshots/ folder). One harness shim is used and documented in the test file (`scrollIntoView`, absent in jsdom, present in browsers).
- The code under test is byte-identical to the LIVE deployment: on 2026-11-26, `index.html`, `js/engine.js`, `js/app.js` and `css/styles.css` were downloaded from https://multitalentedservices.github.io/restaurant-food-cost-calculator/ and `cmp`-verified identical to this repo.

## Verdict

**The calculator's claimed behaviours are VERIFIED-BY-RERUN as of 2026-11-26: 108/108 automated tests pass against the exact shipped (and live-served) code. No defects found; no product code was changed by this task — only tests and this report were added.** Finding F-B12 is closed.
