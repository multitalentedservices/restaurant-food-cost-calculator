/*
 * BalanceBit — Restaurant Food-Cost & POS Total-Cost Calculator
 * Calculation engine (AICOS-178). Pure functions: no DOM, no storage.
 * Loads in the browser as window.CalcEngine and in Node via module.exports,
 * so QA tests the exact code that ships.
 *
 * Every figure this engine uses is either an owner input, a cited BENCHMARK,
 * or a labelled ASSUMPTION. Nothing here is presented as a measured fact
 * about the owner's business, and no POS price exists anywhere in this file.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  root.CalcEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var BENCHMARKS = {
    /* Healthy restaurant food cost is widely cited at 28–35% of sales.
       Source: 7shifts, "Restaurant Metrics" —
       https://www.7shifts.com/blog/restaurant-metrics/
       (corroborated by the Lithos POS food-cost guide, 28–35%). */
    targetFoodCostPct: { value: 31, min: 20, max: 45, kind: 'BENCHMARK' },
    /* Commercial kitchens waste 4–10% of food purchased before it reaches a
       guest. Source: Champions 12.3 / ReFED data compiled at
       https://www.duck-hub.com/blog/restaurant-food-waste-statistics
       The default below is an adjustable planning figure inside that range. */
    wastePct: { value: 5, min: 0, max: 15, kind: 'ASSUMPTION (default inside a cited 4–10% benchmark range)' },
    wasteFloorPct: 4, /* low end of the cited range — a well-run kitchen still wastes ~this much */
    /* No citable published billing-error rate was found in the Stage-0
       research pass. These are adjustable planning assumptions and are
       labelled ASSUMPTION in the UI — never statistics. */
    billingErrorRates: {
      manual: { value: 2.0, kind: 'ASSUMPTION' },
      basic:  { value: 0.8, kind: 'ASSUMPTION' },
      none:   { value: 3.0, kind: 'ASSUMPTION' }
    },
    billingErrorRate: { min: 0, max: 10 },
    posReductionPct: { value: 40, min: 0, max: 90, kind: 'ASSUMPTION' }
  };

  function isFiniteNumber(n) { return typeof n === 'number' && isFinite(n); }

  /* input: {
       sales, branches, costMode: 'pct'|'spend', foodCostPct, ingredientSpend,
       billingMethod: 'manual'|'basic'|'none', billingStaff,
       knownLoss: number|null,
       assumptions: { targetPct, wastePct, billingRatePct, posReductionPct }
     }
     returns { ok, errors: {field: message} } */
  function validate(input) {
    var errors = {};
    if (!isFiniteNumber(input.sales) || input.sales <= 0) {
      errors.sales = 'Enter your monthly sales — a number above zero.';
    } else if (input.sales > 10000000000) {
      errors.sales = 'That figure looks too large — check for an extra zero.';
    }
    if (!isFiniteNumber(input.branches) || Math.floor(input.branches) !== input.branches ||
        input.branches < 1 || input.branches > 200) {
      errors.branches = 'Enter a whole number of branches (1–200).';
    }
    if (input.costMode === 'pct') {
      if (!isFiniteNumber(input.foodCostPct) || input.foodCostPct <= 0 || input.foodCostPct > 95) {
        errors.foodCostPct = 'Enter your food-cost % (above 0, up to 95).';
      }
    } else if (input.costMode === 'spend') {
      if (!isFiniteNumber(input.ingredientSpend) || input.ingredientSpend <= 0) {
        errors.ingredientSpend = 'Enter your monthly ingredient spend — a number above zero.';
      } else if (isFiniteNumber(input.sales) && input.ingredientSpend / input.sales * 100 > 95) {
        errors.ingredientSpend = 'That spend is over 95% of sales — please check the figures.';
      }
    } else {
      errors.foodCostPct = 'Choose how you want to enter ingredient cost.';
    }
    if (['manual', 'basic', 'none'].indexOf(input.billingMethod) === -1) {
      errors.billingMethod = 'Choose your current billing method.';
    }
    if (!isFiniteNumber(input.billingStaff) || Math.floor(input.billingStaff) !== input.billingStaff ||
        input.billingStaff < 0 || input.billingStaff > 500) {
      errors.billingStaff = 'Enter billing staff as a whole number (0–500).';
    }
    if (input.knownLoss !== null && input.knownLoss !== undefined) {
      if (!isFiniteNumber(input.knownLoss) || input.knownLoss < 0) {
        errors.knownLoss = 'Enter a loss figure of zero or more — or leave it blank.';
      } else if (isFiniteNumber(input.sales) && input.knownLoss > input.sales) {
        errors.knownLoss = 'The known loss cannot exceed monthly sales.';
      }
    }
    var a = input.assumptions || {};
    if (!isFiniteNumber(a.targetPct) || a.targetPct < BENCHMARKS.targetFoodCostPct.min || a.targetPct > BENCHMARKS.targetFoodCostPct.max) {
      errors.targetPct = 'Target food-cost % must be between 20 and 45.';
    }
    if (!isFiniteNumber(a.wastePct) || a.wastePct < BENCHMARKS.wastePct.min || a.wastePct > BENCHMARKS.wastePct.max) {
      errors.wastePct = 'Wastage % must be between 0 and 15.';
    }
    if (!isFiniteNumber(a.billingRatePct) || a.billingRatePct < BENCHMARKS.billingErrorRate.min || a.billingRatePct > BENCHMARKS.billingErrorRate.max) {
      errors.billingRatePct = 'Billing-error % must be between 0 and 10.';
    }
    if (!isFiniteNumber(a.posReductionPct) || a.posReductionPct < BENCHMARKS.posReductionPct.min || a.posReductionPct > BENCHMARKS.posReductionPct.max) {
      errors.posReductionPct = 'Loss-reduction % must be between 0 and 90.';
    }
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /* Assumes validate() passed. Returns the full itemised breakdown. */
  function compute(input) {
    var a = input.assumptions;
    var spend = input.costMode === 'pct'
      ? input.sales * input.foodCostPct / 100
      : input.ingredientSpend;
    var foodCostPct = input.costMode === 'pct'
      ? input.foodCostPct
      : spend / input.sales * 100;

    var foodCostGapLoss = Math.max(0, foodCostPct - a.targetPct) * input.sales / 100;
    var billingErrorLoss = input.sales * a.billingRatePct / 100;
    /* Only waste ABOVE the well-run-kitchen floor counts, so this line never
       double-counts the food-cost gap above (the benchmark band already
       assumes a normal kitchen's waste). */
    var excessWasteLoss = spend * Math.max(0, a.wastePct - BENCHMARKS.wasteFloorPct) / 100;

    var knownLossUsed = input.knownLoss !== null && input.knownLoss !== undefined;
    var billingWasteLoss = knownLossUsed ? input.knownLoss : billingErrorLoss + excessWasteLoss;

    var totalMonthly = foodCostGapLoss + billingWasteLoss;
    var yearly = totalMonthly * 12;
    var potentialYearlySaving = yearly * a.posReductionPct / 100;

    return {
      sales: input.sales,
      branches: input.branches,
      billingMethod: input.billingMethod,
      billingStaff: input.billingStaff,
      spend: spend,
      foodCostPct: foodCostPct,
      targetPct: a.targetPct,
      foodCostGapLoss: foodCostGapLoss,
      billingErrorLoss: billingErrorLoss,
      excessWasteLoss: excessWasteLoss,
      knownLossUsed: knownLossUsed,
      knownLoss: knownLossUsed ? input.knownLoss : null,
      billingWasteLoss: billingWasteLoss,
      totalMonthly: totalMonthly,
      yearly: yearly,
      perBranchMonthly: totalMonthly / input.branches,
      posReductionPct: a.posReductionPct,
      potentialYearlySaving: potentialYearlySaving,
      remainingYearlyLoss: yearly - potentialYearlySaving
    };
  }

  /* Pakistani/Indian digit grouping (lakh/crore), ICU-independent. */
  function groupDigits(intStr) {
    if (intStr.length <= 3) { return intStr; }
    var tail = intStr.slice(-3);
    var head = intStr.slice(0, -3);
    var parts = [];
    while (head.length > 2) {
      parts.unshift(head.slice(-2));
      head = head.slice(0, -2);
    }
    if (head.length) { parts.unshift(head); }
    return parts.join(',') + ',' + tail;
  }

  function formatPKR(n) {
    var rounded = Math.round(n);
    var sign = rounded < 0 ? '-' : '';
    return sign + 'PKR ' + groupDigits(String(Math.abs(rounded)));
  }

  function formatPct(n) {
    return (Math.round(n * 10) / 10).toString().replace(/\.0$/, '') + '%';
  }

  return {
    BENCHMARKS: BENCHMARKS,
    validate: validate,
    compute: compute,
    formatPKR: formatPKR,
    formatPct: formatPct
  };
});
