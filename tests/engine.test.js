/*
 * Engine test suite — js/engine.js (the exact file shipped to the browser).
 * Zero dependencies. Run:  node tests/engine.test.js
 * Added 2026-11-26 to make the BUILD-RECORD test claims re-runnable
 * (see TEST-REPORT.md). Every expected figure below was hand-computed
 * from the documented formulas before being written here.
 */
'use strict';
const assert = require('assert');
const E = require('../js/engine.js');

let pass = 0, fail = 0;
const failures = [];
function test(name, fn) {
  try { fn(); pass++; console.log('  PASS  ' + name); }
  catch (e) { fail++; failures.push(name + ' :: ' + e.message); console.log('  FAIL  ' + name + ' :: ' + e.message); }
}
const eq = (a, b, what) => assert.strictEqual(a, b, (what || 'value') + ': expected ' + b + ', got ' + a);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, (what || 'value') + ': expected ' + b + ', got ' + a);

const A = (over) => Object.assign({ targetPct: 31, wastePct: 5, billingRatePct: 2, posReductionPct: 40 }, over || {});
const base = (over) => Object.assign({
  sales: 2400000, branches: 2, costMode: 'pct', foodCostPct: 38, ingredientSpend: NaN,
  billingMethod: 'manual', billingStaff: 3, knownLoss: null, assumptions: A()
}, over || {});

console.log('--- Worked Example 1 (BUILD-RECORD sample restaurant) ---');
test('Ex1: spend = 38% of 2,400,000 = 912,000', () => near(E.compute(base()).spend, 912000, 'spend'));
test('Ex1: foodCostGapLoss = (38-31)% of sales = 168,000', () => near(E.compute(base()).foodCostGapLoss, 168000));
test('Ex1: billingErrorLoss = 2% of sales = 48,000', () => near(E.compute(base()).billingErrorLoss, 48000));
test('Ex1: excessWasteLoss = spend x (5-4)% = 9,120', () => near(E.compute(base()).excessWasteLoss, 9120));
test('Ex1: totalMonthly = 225,120', () => near(E.compute(base()).totalMonthly, 225120));
test('Ex1: yearly = 2,701,440', () => near(E.compute(base()).yearly, 2701440));
test('Ex1: perBranchMonthly = 112,560', () => near(E.compute(base()).perBranchMonthly, 112560));
test('Ex1: potentialYearlySaving at 40% = 1,080,576', () => near(E.compute(base()).potentialYearlySaving, 1080576));
test('Ex1: remainingYearlyLoss = 1,620,864', () => near(E.compute(base()).remainingYearlyLoss, 1620864));
test('Ex1: knownLossUsed = false, knownLoss = null', () => { const r = E.compute(base()); eq(r.knownLossUsed, false); eq(r.knownLoss, null); });

console.log('--- Worked Example 2 (spend mode + known loss) ---');
const ex2 = () => base({ sales: 1000000, branches: 1, costMode: 'spend', ingredientSpend: 340000, foodCostPct: NaN, knownLoss: 25000, assumptions: A({ posReductionPct: 50 }) });
test('Ex2: derived foodCostPct = 34', () => near(E.compute(ex2()).foodCostPct, 34));
test('Ex2: gap = (34-31)% of 1,000,000 = 30,000', () => near(E.compute(ex2()).foodCostGapLoss, 30000));
test('Ex2: known loss REPLACES billing+waste (billingWasteLoss = 25,000)', () => near(E.compute(ex2()).billingWasteLoss, 25000));
test('Ex2: totalMonthly = 55,000', () => near(E.compute(ex2()).totalMonthly, 55000));
test('Ex2: yearly = 660,000 and saving at 50% = 330,000', () => { const r = E.compute(ex2()); near(r.yearly, 660000); near(r.potentialYearlySaving, 330000); });

console.log('--- Supplementary worked examples (from the round-2 browser record) ---');
test('Supp: spend-mode UI example totals 41,400 (30,000 gap + 8,000 billing @0.8% + 3,400 waste)', () => {
  const r = E.compute(base({ sales: 1000000, branches: 1, costMode: 'spend', ingredientSpend: 340000, foodCostPct: NaN, billingMethod: 'basic', assumptions: A({ billingRatePct: 0.8 }) }));
  near(r.foodCostGapLoss, 30000); near(r.billingErrorLoss, 8000); near(r.excessWasteLoss, 3400); near(r.totalMonthly, 41400);
});
test('Supp: sample + known loss 60,000 totals 228,000 (browser known-loss path figure)', () => {
  const r = E.compute(base({ knownLoss: 60000 }));
  near(r.billingWasteLoss, 60000); near(r.totalMonthly, 228000);
});
test('Supp: sample with POS reduction 50% -> saving 1,350,720 (live-update figure)', () => {
  near(E.compute(base({ assumptions: A({ posReductionPct: 50 }) })).potentialYearlySaving, 1350720);
});

console.log('--- Compute behaviour / edge cases ---');
test('Gap floor: food cost BELOW target (28% vs 31%) -> gap loss 0, never negative', () => {
  near(E.compute(base({ foodCostPct: 28 })).foodCostGapLoss, 0);
});
test('Gap floor: food cost exactly AT target -> gap loss 0', () => {
  near(E.compute(base({ foodCostPct: 31 })).foodCostGapLoss, 0);
});
test('Waste floor: waste 3% (below 4% floor) -> excess waste loss 0', () => {
  near(E.compute(base({ assumptions: A({ wastePct: 3 }) })).excessWasteLoss, 0);
});
test('Waste floor: waste exactly 4% -> excess waste loss 0', () => {
  near(E.compute(base({ assumptions: A({ wastePct: 4 }) })).excessWasteLoss, 0);
});
test('Waste max: waste 15% -> excess = spend x 11%', () => {
  near(E.compute(base({ assumptions: A({ wastePct: 15 }) })).excessWasteLoss, 912000 * 0.11);
});
test('knownLoss = 0 is USED (replaces billing+waste with 0)', () => {
  const r = E.compute(base({ knownLoss: 0 })); eq(r.knownLossUsed, true); near(r.billingWasteLoss, 0); near(r.totalMonthly, 168000);
});
test('knownLoss undefined behaves as blank', () => {
  eq(E.compute(base({ knownLoss: undefined })).knownLossUsed, false);
});
test('perBranchMonthly divides by branches (3 branches)', () => {
  near(E.compute(base({ branches: 3 })).perBranchMonthly, 225120 / 3);
});
test('posReduction 0% -> saving 0, remaining = yearly', () => {
  const r = E.compute(base({ assumptions: A({ posReductionPct: 0 }) })); near(r.potentialYearlySaving, 0); near(r.remainingYearlyLoss, r.yearly);
});
test('posReduction 90% (max) -> saving = 90% of yearly', () => {
  near(E.compute(base({ assumptions: A({ posReductionPct: 90 }) })).potentialYearlySaving, 2701440 * 0.9);
});
test('pct mode echoes input foodCostPct; spend field ignored', () => {
  const r = E.compute(base({ ingredientSpend: 5 })); near(r.foodCostPct, 38); near(r.spend, 912000);
});

console.log('--- Validation: invalid inputs rejected with the right field error ---');
const bad = (name, over, field) => test(name, () => {
  const v = E.validate(base(over)); eq(v.ok, false, 'ok'); assert.ok(v.errors[field], 'expected error on ' + field + ', got ' + JSON.stringify(v.errors));
});
bad('sales = 0 rejected', { sales: 0 }, 'sales');
bad('sales negative rejected', { sales: -5 }, 'sales');
bad('sales blank (NaN) rejected', { sales: NaN }, 'sales');
bad('sales absurd (>1e10) rejected', { sales: 10000000001 }, 'sales');
bad('branches = 0 rejected', { branches: 0 }, 'branches');
bad('branches = 2.5 (fractional) rejected', { branches: 2.5 }, 'branches');
bad('branches = 201 rejected', { branches: 201 }, 'branches');
bad('foodCostPct = 0 rejected', { foodCostPct: 0 }, 'foodCostPct');
bad('foodCostPct = 96 rejected', { foodCostPct: 96 }, 'foodCostPct');
bad('spend mode: spend = 0 rejected', { costMode: 'spend', ingredientSpend: 0 }, 'ingredientSpend');
bad('spend mode: spend > 95% of sales rejected', { costMode: 'spend', sales: 100000, ingredientSpend: 96000 }, 'ingredientSpend');
bad('unknown costMode rejected', { costMode: 'guess' }, 'foodCostPct');
bad('invalid billingMethod rejected', { billingMethod: 'smoke-signals' }, 'billingMethod');
bad('billingStaff = -1 rejected', { billingStaff: -1 }, 'billingStaff');
bad('billingStaff = 1.5 rejected', { billingStaff: 1.5 }, 'billingStaff');
bad('billingStaff = 501 rejected', { billingStaff: 501 }, 'billingStaff');
bad('knownLoss negative rejected', { knownLoss: -1 }, 'knownLoss');
bad('knownLoss > sales rejected', { knownLoss: 2400001 }, 'knownLoss');
bad('targetPct = 19 rejected', { assumptions: A({ targetPct: 19 }) }, 'targetPct');
bad('targetPct = 46 rejected', { assumptions: A({ targetPct: 46 }) }, 'targetPct');
bad('wastePct = 16 rejected', { assumptions: A({ wastePct: 16 }) }, 'wastePct');
bad('wastePct negative rejected', { assumptions: A({ wastePct: -0.1 }) }, 'wastePct');
bad('billingRatePct = 10.5 rejected', { assumptions: A({ billingRatePct: 10.5 }) }, 'billingRatePct');
bad('posReductionPct = 91 rejected', { assumptions: A({ posReductionPct: 91 }) }, 'posReductionPct');
bad('missing assumptions object rejected (no crash)', { assumptions: undefined }, 'targetPct');

console.log('--- Validation: boundary inputs accepted ---');
const good = (name, over) => test(name, () => eq(E.validate(base(over)).ok, true, 'ok: ' + JSON.stringify(E.validate(base(over)).errors)));
good('base sample input valid', {});
good('branches = 1 and = 200 valid', { branches: 1 });
good('branches = 200 valid', { branches: 200 });
good('foodCostPct = 95 (max) valid', { foodCostPct: 95 });
good('spend exactly 95% of sales valid', { costMode: 'spend', sales: 100000, ingredientSpend: 95000 });
good('knownLoss = sales (equal) valid', { knownLoss: 2400000 });
good('knownLoss blank (null) valid', { knownLoss: null });
good('billingStaff = 0 valid', { billingStaff: 0 });
good('assumption bounds valid: target 20, waste 0, rate 0, reduction 0', { assumptions: A({ targetPct: 20, wastePct: 0, billingRatePct: 0, posReductionPct: 0 }) });
good('assumption bounds valid: target 45, waste 15, rate 10, reduction 90', { assumptions: A({ targetPct: 45, wastePct: 15, billingRatePct: 10, posReductionPct: 90 }) });

console.log('--- Formatting (PKR lakh/crore grouping + rounding) ---');
test('formatPKR(225120) = "PKR 2,25,120"', () => eq(E.formatPKR(225120), 'PKR 2,25,120'));
test('formatPKR(2701440) = "PKR 27,01,440"', () => eq(E.formatPKR(2701440), 'PKR 27,01,440'));
test('formatPKR(100000) = "PKR 1,00,000"', () => eq(E.formatPKR(100000), 'PKR 1,00,000'));
test('formatPKR(10000000) = "PKR 1,00,00,000" (one crore)', () => eq(E.formatPKR(10000000), 'PKR 1,00,00,000'));
test('formatPKR(999) = "PKR 999" (no grouping under 1000)', () => eq(E.formatPKR(999), 'PKR 999'));
test('formatPKR(1000) = "PKR 1,000"', () => eq(E.formatPKR(1000), 'PKR 1,000'));
test('formatPKR(0) = "PKR 0"', () => eq(E.formatPKR(0), 'PKR 0'));
test('formatPKR rounds: 100.4 -> "PKR 100", 100.5 -> "PKR 101"', () => { eq(E.formatPKR(100.4), 'PKR 100'); eq(E.formatPKR(100.5), 'PKR 101'); });
test('formatPKR negative: -1500 -> "-PKR 1,500"', () => eq(E.formatPKR(-1500), '-PKR 1,500'));
test('formatPct(31) = "31%" (trailing .0 stripped)', () => eq(E.formatPct(31), '31%'));
test('formatPct(31.25) rounds to 1dp = "31.3%"', () => eq(E.formatPct(31.25), '31.3%'));
test('formatPct(0) = "0%"', () => eq(E.formatPct(0), '0%'));
test('formatPct(33.333) = "33.3%"', () => eq(E.formatPct(33.333), '33.3%'));

console.log('--- Benchmark constants (as documented in the UI/record) ---');
test('BENCHMARKS: target 31 (range 20-45), waste default 5, floor 4', () => {
  eq(E.BENCHMARKS.targetFoodCostPct.value, 31); eq(E.BENCHMARKS.wasteFloorPct, 4); eq(E.BENCHMARKS.wastePct.value, 5);
});
test('BENCHMARKS: billing rates manual 2.0 / basic 0.8 / none 3.0', () => {
  eq(E.BENCHMARKS.billingErrorRates.manual.value, 2.0); eq(E.BENCHMARKS.billingErrorRates.basic.value, 0.8); eq(E.BENCHMARKS.billingErrorRates.none.value, 3.0);
});

console.log('\nENGINE SUITE: ' + pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' total');
if (failures.length) { console.log('FAILURES:\n - ' + failures.join('\n - ')); }
process.exit(fail ? 1 : 0);
