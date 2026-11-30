/* Standalone entry: node server/index.js  (port: CALC_API_PORT, default 7081)
 * Uses the JSON file store until the PostgreSQL layer (schema.sql) is wired at
 * hosting time. Data file: server/data/leads.json (gitignored). */
'use strict';
const path = require('path');
const { createLeadsServer, createFileStore } = require('./leads-api');
const store = createFileStore(path.join(__dirname, 'data', 'leads.json'));
const port = Number(process.env.CALC_API_PORT || 7081);
createLeadsServer(store).listen(port, () => {
  console.log('calculator leads API listening on :' + port + ' (POST /v1/calculator/leads)');
});
