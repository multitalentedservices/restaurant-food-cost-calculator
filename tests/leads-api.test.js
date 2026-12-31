/* Lead-capture API suite — zero dependencies. Run: node tests/leads-api.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLeadsServer, createMemoryStore, createJsonlStore } = require('../server/leads-api');

let passed = 0, failed = 0;
function check(name, fn) {
  return Promise.resolve().then(fn)
    .then(() => { passed++; console.log('  ok  ' + name); })
    .catch(e => { failed++; console.log('FAIL  ' + name + ' — ' + e.message); });
}

async function main() {
  const store = createMemoryStore();
  const server = createLeadsServer(store);
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (body, raw) => fetch(base + '/v1/calculator/leads', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: raw !== undefined ? raw : JSON.stringify(body)
  });

  await check('valid lead (03xx number) -> 201, normalised +92, stored', async () => {
    const r = await post({ name: 'Ahmed Raza', business: 'Cafe Test', whatsapp: '0300 1234567', estimate: { totalMonthly: 12500.4, yearly: 150000 } });
    assert.strictEqual(r.status, 201);
    const j = await r.json();
    assert.strictEqual(j.ok, true); assert.strictEqual(j.duplicate, false);
    assert.strictEqual(store.rows.length, 1);
    assert.strictEqual(store.rows[0].whatsapp, '+923001234567');
    assert.strictEqual(store.rows[0].estimate.totalMonthly, 12500);
    assert.strictEqual(store.rows[0].source, 'food-cost-calculator');
  });
  await check('same WhatsApp again -> 201 with duplicate:true', async () => {
    const r = await post({ name: 'Ahmed Raza', business: 'Cafe Test', whatsapp: '+923001234567' });
    assert.strictEqual(r.status, 201);
    assert.strictEqual((await r.json()).duplicate, true);
    assert.strictEqual(store.rows.length, 2);
    assert.strictEqual(store.rows[1].estimate, null);
  });
  await check('invalid WhatsApp -> 400 with field error', async () => {
    const r = await post({ name: 'Ahmed Raza', business: 'Cafe Test', whatsapp: '12345' });
    assert.strictEqual(r.status, 400);
    assert.ok((await r.json()).fields.whatsapp);
    assert.strictEqual(store.rows.length, 2);
  });
  await check('short name / short business -> 400', async () => {
    const r = await post({ name: 'A', business: 'B', whatsapp: '0321 7654321' });
    assert.strictEqual(r.status, 400);
    const j = await r.json();
    assert.ok(j.fields.name && j.fields.business);
  });
  await check('bad estimate shape -> 400', async () => {
    const r = await post({ name: 'Ahmed Raza', business: 'Cafe Test', whatsapp: '0321 7654321', estimate: { totalMonthly: -5, yearly: 10 } });
    assert.strictEqual(r.status, 400);
    assert.ok((await r.json()).fields.estimate);
  });
  await check('malformed JSON -> 400 invalid_json', async () => {
    const r = await post(null, '{not json');
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).error, 'invalid_json');
  });
  await check('oversized body -> 413', async () => {
    const r = await post(null, 'x'.repeat(20 * 1024));
    assert.strictEqual(r.status, 413);
  });
  await check('GET on leads path -> 405; unknown path -> 404; /health -> 200', async () => {
    assert.strictEqual((await fetch(base + '/v1/calculator/leads')).status, 405);
    assert.strictEqual((await fetch(base + '/nope')).status, 404);
    const h = await fetch(base + '/health');
    assert.strictEqual(h.status, 200);
    assert.strictEqual((await h.json()).leads, 2);
  });
  await check('phone alias + business_type + source + inputs accepted and stored', async () => {
    const r = await post({ name: 'Bilal Khan', business: 'Burger Lab', phone: '0322 9876543', business_type: 'Fast food', source: 'food-cost-calculator', inputs: { monthlySales: 900000, branches: 2, foodCostPct: 36 } });
    assert.strictEqual(r.status, 201);
    const row = store.rows[store.rows.length - 1];
    assert.strictEqual(row.whatsapp, '+923229876543');
    assert.strictEqual(row.business_type, 'Fast food');
    assert.strictEqual(row.inputs.monthlySales, 900000);
    assert.strictEqual(row.inputs.branches, 2);
  });
  await check('bad inputs shape -> 400 with field error', async () => {
    const r = await post({ name: 'Bilal Khan', business: 'Burger Lab', whatsapp: '0322 9876543', inputs: { nested: { deep: 1 } } });
    assert.strictEqual(r.status, 400);
    assert.ok((await r.json()).fields.inputs);
  });
  await check('CORS preflight -> 204 with allow-origin', async () => {
    const r = await fetch(base + '/v1/calculator/leads', { method: 'OPTIONS' });
    assert.strictEqual(r.status, 204);
    assert.strictEqual(r.headers.get('access-control-allow-origin'), '*');
  });
  await check('JSONL file store: record lands on disk, duplicate flagged, reload keeps rows', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calc-leads-'));
    const file = path.join(dir, 'leads.jsonl');
    const store2 = createJsonlStore(file);
    const server2 = createLeadsServer(store2);
    await new Promise(r => server2.listen(0, '127.0.0.1', r));
    const base2 = 'http://127.0.0.1:' + server2.address().port;
    const post2 = body => fetch(base2 + '/v1/calculator/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const sample = { name: 'Sara Malik', business: 'Cafe Jsonl', whatsapp: '0333 5551234', business_type: 'Cafe', inputs: { monthlySales: 500000 } };
    assert.strictEqual((await post2(sample)).status, 201);
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
    assert.strictEqual(lines.length, 1);
    const landed = JSON.parse(lines[0]);
    assert.strictEqual(landed.whatsapp, '+923335551234');
    assert.strictEqual(landed.business_type, 'Cafe');
    const dup = await post2(sample);
    assert.strictEqual(dup.status, 201);
    assert.strictEqual((await dup.json()).duplicate, true);
    const h = await fetch(base2 + '/health');
    assert.strictEqual((await h.json()).leads, 2);
    server2.close();
    const reloaded = createJsonlStore(file);
    assert.strictEqual(reloaded.rows.length, 2);
    assert.strictEqual(reloaded.findByWhatsapp('+923335551234').length, 2);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  server.close();
  console.log('\nleads-api: ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
main();
