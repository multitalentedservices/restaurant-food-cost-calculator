/* Runs both suites and prints a combined verdict. Usage:
 *   node tests/engine.test.js     (engine only, zero dependencies)
 *   cd tests && npm install       (one-time, fetches jsdom for the UI suite)
 *   node tests/run-all.js         (both suites)
 */
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
let failed = false;
for (const f of ['engine.test.js', 'ui.test.js', 'leads-api.test.js']) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (r.status !== 0) failed = true;
}
console.log(failed ? '\nCOMBINED: FAILURES PRESENT (see above)' : '\nCOMBINED: ALL SUITES PASS');
process.exit(failed ? 1 : 0);
