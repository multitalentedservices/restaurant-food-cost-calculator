/* Standalone entry: node server/index.js  (port: CALC_API_PORT, default 7081)
 * Uses the append-only JSONL store until the PostgreSQL layer (schema.sql) is
 * wired at hosting time. Data file: server/data/leads.jsonl (gitignored). */
'use strict';
const path = require('path');
const { createLeadsServer, createJsonlStore } = require('./leads-api');
const store = createJsonlStore(path.join(__dirname, 'data', 'leads.jsonl'));
const port = Number(process.env.CALC_API_PORT || 7081);
createLeadsServer(store).listen(port, () => {
  console.log('calculator leads API listening on :' + port + ' (POST /v1/calculator/leads)');
});
