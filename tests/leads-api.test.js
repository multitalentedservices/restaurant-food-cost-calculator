/* Lead-capture API suite — zero dependencies. Run: node tests/leads-api.test.js */
'use strict';
const assert = require('assert');
const { createLeadsServer, createMemoryStore } = require('../server/leads-api');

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

  server.close();
  console.log('\nleads-api: ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
main();
