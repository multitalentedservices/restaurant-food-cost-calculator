/*
 * BalanceBit — Restaurant Food-Cost & POS Total-Cost Calculator
 * UI controller (AICOS-177). Owns: form state, validation display, rendering,
 * and the LOCAL lead store. All maths lives in js/engine.js (AICOS-178) —
 * this file never calculates a figure itself.
 * Lead submissions are stored in this browser only (localStorage).
 * Nothing is sent anywhere; there are no external calls in this file.
 */
(function () {
  'use strict';
  var E = window.CalcEngine;
  var LEAD_KEY = 'balancebit_calc_leads_v1';

  function $(id) { return document.getElementById(id); }
  function num(id) {
    var v = $(id).value.trim();
    return v === '' ? NaN : parseFloat(v);
  }

  var METHOD_LABELS = {
    manual: 'billing manually (paper bills)',
    basic: 'billing on basic software',
    none: 'with no fixed billing system'
  };

  var lastInput = null;

  /* ---------- initial state ---------- */
  function initAssumptions() {
    $('targetPct').value = E.BENCHMARKS.targetFoodCostPct.value;
    $('wastePct').value = E.BENCHMARKS.wastePct.value;
    $('posReductionPct').value = E.BENCHMARKS.posReductionPct.value;
    syncBillingRate();
  }
  function syncBillingRate() {
    var method = $('billingMethod').value;
    $('billingRatePct').value = E.BENCHMARKS.billingErrorRates[method].value;
  }

  /* ---------- cost-mode toggle ---------- */
  function syncCostMode() {
    var mode = document.querySelector('input[name="costMode"]:checked').value;
    $('cost-pct-wrap').hidden = mode !== 'pct';
    $('cost-spend-wrap').hidden = mode !== 'spend';
  }

  /* ---------- read + validate ---------- */
  function readInput() {
    var mode = document.querySelector('input[name="costMode"]:checked').value;
    var knownRaw = $('knownLoss').value.trim();
    return {
      sales: num('sales'),
      branches: num('branches'),
      costMode: mode,
      foodCostPct: num('foodCostPct'),
      ingredientSpend: num('ingredientSpend'),
      billingMethod: $('billingMethod').value,
      billingStaff: num('billingStaff'),
      knownLoss: knownRaw === '' ? null : parseFloat(knownRaw),
      assumptions: {
        targetPct: num('targetPct'),
        wastePct: num('wastePct'),
        billingRatePct: num('billingRatePct'),
        posReductionPct: num('posReductionPct')
      }
    };
  }

  var FIELD_IDS = ['sales', 'branches', 'billingStaff', 'foodCostPct', 'ingredientSpend',
    'billingMethod', 'knownLoss', 'targetPct', 'wastePct', 'billingRatePct', 'posReductionPct'];

  function showErrors(errors) {
    var firstBad = null;
    FIELD_IDS.forEach(function (f) {
      var errEl = $('err-' + f);
      var inputEl = $(f);
      if (!errEl) { return; }
      if (errors[f]) {
        errEl.textContent = errors[f];
        errEl.hidden = false;
        if (inputEl) { inputEl.setAttribute('aria-invalid', 'true'); }
        if (!firstBad && inputEl) { firstBad = inputEl; }
      } else {
        errEl.hidden = true;
        if (inputEl) { inputEl.removeAttribute('aria-invalid'); }
      }
    });
    return firstBad;
  }

  /* ---------- render ---------- */
  function render(r) {
    $('bill-sub').textContent =
      'For a ' + r.branches + '-branch restaurant ' + METHOD_LABELS[r.billingMethod] +
      ' · monthly sales ' + E.formatPKR(r.sales) +
      ' · ' + r.billingStaff + ' staff on billing';

    $('note-gap').textContent =
      'your food cost ' + E.formatPct(r.foodCostPct) + ' vs ' + E.formatPct(r.targetPct) + ' target' +
      (r.foodCostGapLoss === 0 ? ' — at or under target, no gap loss' : '');
    $('line-gap').textContent = E.formatPKR(r.foodCostGapLoss);

    if (r.knownLossUsed) {
      $('row-billing').hidden = true;
      $('row-waste').hidden = true;
      $('row-known').hidden = false;
      $('line-known').textContent = E.formatPKR(r.knownLoss);
    } else {
      $('row-billing').hidden = false;
      $('row-waste').hidden = false;
      $('row-known').hidden = true;
      $('note-billing').textContent = 'at the rate set in Assumptions, on monthly sales';
      $('line-billing').textContent = E.formatPKR(r.billingErrorLoss);
      $('note-waste').textContent = 'only the share above a well-run kitchen\u2019s 4% floor, on ingredient spend of ' + E.formatPKR(r.spend);
      $('line-waste').textContent = E.formatPKR(r.excessWasteLoss);
    }

    $('line-total').textContent = E.formatPKR(r.totalMonthly);
    $('line-branch').textContent = E.formatPKR(r.perBranchMonthly);
    $('line-year').textContent = E.formatPKR(r.yearly);
    $('saving-pct').textContent = E.formatPct(r.posReductionPct);
    $('saving-figure').textContent = E.formatPKR(r.potentialYearlySaving);

    $('result-col').hidden = false;
  }

  function calculate(scroll) {
    var input = readInput();
    var v = E.validate(input);
    var firstBad = showErrors(v.errors);
    if (!v.ok) {
      if (firstBad) { firstBad.focus(); }
      return false;
    }
    lastInput = input;
    render(E.compute(input));
    if (scroll) {
      $('result-col').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return true;
  }

  /* ---------- events ---------- */
  $('calc-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var btn = $('calc-btn');
    var input = readInput();
    var v = E.validate(input);
    var firstBad = showErrors(v.errors);
    if (!v.ok) {
      if (firstBad) { firstBad.focus(); }
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Calculating\u2026';
    setTimeout(function () {
      btn.disabled = false;
      btn.textContent = 'Calculate my loss';
      calculate(true);
    }, 400);
  });

  document.querySelectorAll('input[name="costMode"]').forEach(function (radio) {
    radio.addEventListener('change', syncCostMode);
  });

  $('billingMethod').addEventListener('change', function () {
    syncBillingRate();
    if (lastInput) { calculate(false); }
  });

  /* Any assumption change re-renders a visible result with the new figure —
     no dead controls. */
  ['targetPct', 'wastePct', 'billingRatePct', 'posReductionPct'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (lastInput) { calculate(false); }
    });
  });

  $('sample-btn').addEventListener('click', function () {
    $('sales').value = 2400000;
    $('branches').value = 2;
    $('billingStaff').value = 3;
    document.querySelector('input[name="costMode"][value="pct"]').checked = true;
    syncCostMode();
    $('foodCostPct').value = 38;
    $('billingMethod').value = 'manual';
    syncBillingRate();
    $('knownLoss').value = '';
    $('sample-note').hidden = false;
    calculate(true);
  });

  $('print-btn').addEventListener('click', function () { window.print(); });

  /* ---------- lead form (local storage only) ---------- */
  function normaliseWhatsapp(raw) {
    var d = raw.replace(/[\s\-()]/g, '');
    if (/^03\d{9}$/.test(d)) { return '+92' + d.slice(1); }
    if (/^923\d{9}$/.test(d)) { return '+' + d; }
    if (/^\+923\d{9}$/.test(d)) { return d; }
    return null;
  }

  function leadError(id, msg) {
    var el = $('err-' + id);
    if (msg) {
      el.textContent = msg;
      el.hidden = false;
      $(id).setAttribute('aria-invalid', 'true');
    } else {
      el.hidden = true;
      $(id).removeAttribute('aria-invalid');
    }
    return !msg;
  }

  $('lead-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('leadName').value.trim();
    var business = $('leadBusiness').value.trim();
    var wa = normaliseWhatsapp($('leadWhatsapp').value);
    var ok = true;
    ok = leadError('leadName', name.length >= 2 ? null : 'Please enter your name.') && ok;
    ok = leadError('leadBusiness', business.length >= 2 ? null : 'Please enter your restaurant or business name.') && ok;
    ok = leadError('leadWhatsapp', wa ? null : 'Enter a valid Pakistani WhatsApp number, e.g. 0300 1234567.') && ok;
    if (!ok) { return; }

    var record = {
      name: name,
      business: business,
      whatsapp: wa,
      savedAt: new Date().toISOString(),
      estimate: lastInput ? {
        totalMonthly: Math.round(E.compute(lastInput).totalMonthly),
        yearly: Math.round(E.compute(lastInput).yearly)
      } : null
    };
    var leads = [];
    try {
      leads = JSON.parse(localStorage.getItem(LEAD_KEY) || '[]');
      if (!Array.isArray(leads)) { leads = []; }
    } catch (e) { leads = []; }
    leads.push(record);
    localStorage.setItem(LEAD_KEY, JSON.stringify(leads));

    $('success-detail').textContent =
      'Saved for ' + business + ' (' + wa + '). In this demo build the record stays in this browser\u2019s local storage — nothing was sent anywhere.';
    $('lead-form').hidden = true;
    $('lead-success').hidden = false;
  });

  $('lead-again-btn').addEventListener('click', function () {
    $('lead-form').reset();
    $('lead-form').hidden = false;
    $('lead-success').hidden = true;
  });

  /* ---------- boot ---------- */
  initAssumptions();
  syncCostMode();
})();
