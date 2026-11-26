/*
 * UI functional suite — loads the REAL index.html + js/engine.js + js/app.js
 * into jsdom and drives the page the way the round-2 browser pass did
 * (BUILD-RECORD Stage 4). Requires jsdom (dev-only):
 *   cd tests && npm install && node ui.test.js     (or: node run-all.js)
 * jsdom has no layout engine, so pixel/layout claims (overflow, button
 * height) are NOT re-tested here — they remain screenshot-evidence claims.
 * Timers: app.js delays the calculate render by 400 ms after submit;
 * this suite awaits that where relevant.
 */
'use strict';
const fs = require('fs');
const path = require('path');
let JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { console.error('jsdom not installed — run: cd tests && npm install'); process.exit(2); }

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const engineSrc = fs.readFileSync(path.join(root, 'js', 'engine.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');

let pass = 0, fail = 0; const failures = [];
async function test(name, fn) {
  try { await fn(); pass++; console.log('  PASS  ' + name); }
  catch (e) { fail++; failures.push(name + ' :: ' + e.message); console.log('  FAIL  ' + name + ' :: ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function eq(a, b, what) { if (a !== b) throw new Error((what || 'value') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function freshPage() {
  const dom = new JSDOM(html, { url: 'https://multitalentedservices.github.io/restaurant-food-cost-calculator/', runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.Element.prototype.scrollIntoView = function () {}; // jsdom has no layout/scroll API; browsers do — harness shim only
  dom.window.eval(engineSrc);
  dom.window.eval(appSrc);
  return dom;
}
function submit(dom, formId) {
  const form = dom.window.document.getElementById(formId);
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}
function setVal(dom, id, v) { dom.window.document.getElementById(id).value = v; }
function fire(dom, el, type) { el.dispatchEvent(new dom.window.Event(type, { bubbles: true })); }

(async () => {
  console.log('--- Page structure (static claims from the record) ---');
  {
    const dom = freshPage(); const d = dom.window.document;
    await test('page loads with engine + app, no script error, result hidden initially', () => {
      assert(dom.window.CalcEngine, 'CalcEngine missing');
      eq(d.getElementById('result-col').hidden, true, 'result-col hidden');
    });
    await test('exactly ONE POS anchor (pos.balancebitsolutions.com) in the page', () => {
      eq(d.querySelectorAll('a[href="https://pos.balancebitsolutions.com"]').length, 1);
    });
    await test('assumptions initialise from benchmarks (target 31, waste 5, reduction 40, manual rate 2)', () => {
      eq(d.getElementById('targetPct').value, '31'); eq(d.getElementById('wastePct').value, '5');
      eq(d.getElementById('posReductionPct').value, '40'); eq(d.getElementById('billingRatePct').value, '2');
    });
    await test('cost-mode starts in pct mode (spend wrap hidden)', () => {
      eq(d.getElementById('cost-pct-wrap').hidden, false); eq(d.getElementById('cost-spend-wrap').hidden, true);
    });
  }

  console.log('--- Empty / invalid submit ---');
  {
    const dom = freshPage(); const d = dom.window.document;
    submit(dom, 'calc-form'); await sleep(10);
    await test('empty submit -> sales error shown, result stays hidden', () => {
      eq(d.getElementById('err-sales').hidden, false); assert(d.getElementById('err-sales').textContent.length > 0);
      eq(d.getElementById('result-col').hidden, true, 'result hidden');
    });
    await test('empty submit -> branches + foodCostPct errors shown', () => {
      eq(d.getElementById('err-branches').hidden, false); eq(d.getElementById('err-foodCostPct').hidden, false);
    });
  }

  console.log('--- Sample flow (the round-2 headline figures) ---');
  {
    const dom = freshPage(); const d = dom.window.document;
    d.getElementById('sample-btn').click(); await sleep(10);
    await test('sample -> monthly total on screen "PKR 2,25,120"', () => eq(d.getElementById('line-total').textContent, 'PKR 2,25,120'));
    await test('sample -> yearly on screen "PKR 27,01,440"', () => eq(d.getElementById('line-year').textContent, 'PKR 27,01,440'));
    await test('sample -> gap line "PKR 1,68,000"', () => eq(d.getElementById('line-gap').textContent, 'PKR 1,68,000'));
    await test('sample -> billing "PKR 48,000" and waste "PKR 9,120" lines', () => {
      eq(d.getElementById('line-billing').textContent, 'PKR 48,000'); eq(d.getElementById('line-waste').textContent, 'PKR 9,120');
    });
    await test('sample -> per-branch "PKR 1,12,560" and saving "PKR 10,80,576" at 40%', () => {
      eq(d.getElementById('line-branch').textContent, 'PKR 1,12,560'); eq(d.getElementById('saving-figure').textContent, 'PKR 10,80,576');
    });
    await test('SAMPLE label visible after sample load', () => eq(d.getElementById('sample-note').hidden, false));
    await test('result column revealed after valid calculation', () => eq(d.getElementById('result-col').hidden, false));

    console.log('--- Live assumption update ---');
    setVal(dom, 'posReductionPct', '50'); fire(dom, d.getElementById('posReductionPct'), 'input'); await sleep(10);
    await test('reduction 50% live-updates saving to "PKR 13,50,720"', () => eq(d.getElementById('saving-figure').textContent, 'PKR 13,50,720'));

    console.log('--- Known-loss path (the round-1 P1 regression) ---');
    setVal(dom, 'knownLoss', '60000');
    submit(dom, 'calc-form'); await sleep(500);
    await test('known loss -> billing + waste rows HIDDEN, known row shown (P1 regression check)', () => {
      eq(d.getElementById('row-billing').hidden, true, 'row-billing'); eq(d.getElementById('row-waste').hidden, true, 'row-waste');
      eq(d.getElementById('row-known').hidden, false, 'row-known');
    });
    await test('known loss -> total "PKR 2,28,000", known line "PKR 60,000"', () => {
      eq(d.getElementById('line-total').textContent, 'PKR 2,28,000'); eq(d.getElementById('line-known').textContent, 'PKR 60,000');
    });
    setVal(dom, 'knownLoss', '');
    submit(dom, 'calc-form'); await sleep(500);
    await test('clearing known loss restores billing/waste rows and hides known row', () => {
      eq(d.getElementById('row-billing').hidden, false); eq(d.getElementById('row-known').hidden, true);
      eq(d.getElementById('line-total').textContent, 'PKR 2,25,120');
    });
  }

  console.log('--- Billing method + cost mode sync ---');
  {
    const dom = freshPage(); const d = dom.window.document;
    const sel = d.getElementById('billingMethod'); sel.value = 'basic'; fire(dom, sel, 'change'); await sleep(5);
    await test('billing method "basic" syncs rate assumption to 0.8', () => eq(d.getElementById('billingRatePct').value, '0.8'));
    sel.value = 'none'; fire(dom, sel, 'change'); await sleep(5);
    await test('billing method "none" syncs rate assumption to 3', () => eq(d.getElementById('billingRatePct').value, '3'));
    const spendRadio = d.querySelector('input[name="costMode"][value="spend"]');
    spendRadio.checked = true; fire(dom, spendRadio, 'change'); await sleep(5);
    await test('cost-mode toggle to spend swaps the wraps', () => {
      eq(d.getElementById('cost-spend-wrap').hidden, false); eq(d.getElementById('cost-pct-wrap').hidden, true);
    });
    setVal(dom, 'sales', '1000000'); setVal(dom, 'branches', '1'); setVal(dom, 'billingStaff', '2');
    setVal(dom, 'ingredientSpend', '340000'); sel.value = 'basic'; fire(dom, sel, 'change');
    submit(dom, 'calc-form'); await sleep(500);
    await test('spend mode through the real UI totals "PKR 41,400" (supplementary-pass figure)', () =>
      eq(d.getElementById('line-total').textContent, 'PKR 41,400'));
  }

  console.log('--- Lead form ---');
  {
    const dom = freshPage(); const d = dom.window.document;
    setVal(dom, 'leadName', 'Test Owner'); setVal(dom, 'leadBusiness', 'Test Restaurant'); setVal(dom, 'leadWhatsapp', '12345');
    submit(dom, 'lead-form'); await sleep(5);
    await test('invalid WhatsApp number rejected with field error, nothing stored', () => {
      eq(d.getElementById('err-leadWhatsapp').hidden, false);
      eq(dom.window.localStorage.getItem('balancebit_calc_leads_v1'), null, 'no record stored');
    });
    setVal(dom, 'leadWhatsapp', '0300 1234567');
    submit(dom, 'lead-form'); await sleep(5);
    await test('valid number normalised to +923001234567 and stored as exactly 1 record', () => {
      const recs = JSON.parse(dom.window.localStorage.getItem('balancebit_calc_leads_v1'));
      eq(recs.length, 1); eq(recs[0].whatsapp, '+923001234567'); eq(recs[0].business, 'Test Restaurant');
    });
    await test('success panel shows, form hides after valid lead submit', () => {
      eq(d.getElementById('lead-success').hidden, false); eq(d.getElementById('lead-form').hidden, true);
    });
    d.getElementById('lead-again-btn').click(); await sleep(5);
    await test('"add another" restores the lead form and hides success', () => {
      eq(d.getElementById('lead-form').hidden, false); eq(d.getElementById('lead-success').hidden, true);
    });
    setVal(dom, 'leadName', 'A'); setVal(dom, 'leadBusiness', 'Test Restaurant'); setVal(dom, 'leadWhatsapp', '03001234567');
    submit(dom, 'lead-form'); await sleep(5);
    await test('one-character name rejected', () => eq(d.getElementById('err-leadName').hidden, false));
    setVal(dom, 'leadName', 'Second Owner'); setVal(dom, 'leadWhatsapp', '923001234567');
    submit(dom, 'lead-form'); await sleep(5);
    await test('92-prefixed number (no +) also normalised; second record appended', () => {
      const recs = JSON.parse(dom.window.localStorage.getItem('balancebit_calc_leads_v1'));
      eq(recs.length, 2); eq(recs[1].whatsapp, '+923001234567');
    });
  }

  console.log('--- Security surface (record claim: no innerHTML in app.js) ---');
  await test('app.js contains zero innerHTML usages', () => eq((appSrc.match(/innerHTML/g) || []).length, 0));
  await test('engine.js + app.js make no network calls (fetch/XHR/beacon); URLs in engine.js are source citations in comments only', () => {
    assert(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(engineSrc + appSrc), 'network API found');
    const codeOnly = engineSrc.replace(/\/\*[\s\S]*?\*\//g, '');
    assert(!/https?:\/\//.test(codeOnly), 'URL in engine.js executable code');
    assert(!/https?:\/\//.test(appSrc), 'app.js has a URL');
  });

  console.log('\nUI SUITE: ' + pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' total');
  if (failures.length) console.log('FAILURES:\n - ' + failures.join('\n - '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
