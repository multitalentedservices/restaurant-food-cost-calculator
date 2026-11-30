/*
 * Calculator lead-capture API — POST /v1/calculator/leads
 * Built 2026-11-30 (fix pass; the attach point documented in docs/architecture.md
 * since 2026-11-23). Zero dependencies: Node's built-in http only, matching the
 * calculator repo's no-dependency product rule.
 *
 * Lead shape mirrors the frontend store in js/app.js exactly:
 *   { name, business, whatsapp, estimate: { totalMonthly, yearly } | null }
 * Validation mirrors the frontend rules (name/business >= 2 chars, Pakistani
 * WhatsApp number normalised to +92 form) and re-checks them server-side —
 * client validation is a UX aid, never a trust boundary.
 *
 * Storage: the store interface is { add(record) -> record, findByWhatsapp(n) }.
 * Production target is PostgreSQL (see schema.sql, table calculator_leads);
 * until hosting exists, the file store below persists to a JSON file so the
 * endpoint is runnable and testable anywhere Node runs.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const MAX_BODY_BYTES = 16 * 1024;

/* Same normalisation as js/app.js normaliseWhatsapp(). */
function normaliseWhatsapp(raw) {
  if (typeof raw !== 'string') return null;
  const d = raw.replace(/[\s()-]/g, '');
  if (/^03\d{9}$/.test(d)) return '+92' + d.slice(1);
  if (/^923\d{9}$/.test(d)) return '+' + d;
  if (/^\+923\d{9}$/.test(d)) return d;
  return null;
}

function validateLead(input) {
  const errors = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: { body: 'JSON object required' } };
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const business = typeof input.business === 'string' ? input.business.trim() : '';
  const whatsapp = normaliseWhatsapp(input.whatsapp);
  if (name.length < 2) errors.name = 'name must be at least 2 characters';
  if (business.length < 2) errors.business = 'business must be at least 2 characters';
  if (!whatsapp) errors.whatsapp = 'a valid Pakistani WhatsApp number is required';
  let estimate = null;
  if (input.estimate !== undefined && input.estimate !== null) {
    const e = input.estimate;
    const okNums = e && typeof e === 'object' &&
      Number.isFinite(e.totalMonthly) && Number.isFinite(e.yearly) &&
      e.totalMonthly >= 0 && e.yearly >= 0;
    if (!okNums) errors.estimate = 'estimate must carry non-negative totalMonthly and yearly numbers';
    else estimate = { totalMonthly: Math.round(e.totalMonthly), yearly: Math.round(e.yearly) };
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, business, whatsapp, estimate } };
}

function createMemoryStore() {
  const rows = [];
  return {
    rows,
    add(record) { rows.push(record); return record; },
    findByWhatsapp(n) { return rows.filter(r => r.whatsapp === n); }
  };
}

function createFileStore(file) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  let rows = [];
  if (fs.existsSync(file)) {
    try { rows = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { rows = []; }
    if (!Array.isArray(rows)) rows = [];
  }
  return {
    rows,
    add(record) {
      rows.push(record);
      fs.writeFileSync(file, JSON.stringify(rows, null, 1));
      return record;
    },
    findByWhatsapp(n) { return rows.filter(r => r.whatsapp === n); }
  };
}

function createLeadsServer(store) {
  let seq = store.rows.length;
  return http.createServer((req, res) => {
    const send = (code, obj) => {
      const body = JSON.stringify(obj);
      res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
      res.end(body);
    };
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/health') {
      if (req.method !== 'GET') return send(405, { error: 'method_not_allowed' });
      return send(200, { ok: true, leads: store.rows.length });
    }
    if (url.pathname !== '/v1/calculator/leads') return send(404, { error: 'not_found' });
    if (req.method !== 'POST') return send(405, { error: 'method_not_allowed' });
    const chunks = [];
    let size = 0;
    let tooBig = false;
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY_BYTES) { tooBig = true; return; } // drain & discard, respond on end
      chunks.push(c);
    });
    req.on('error', () => {});
    req.on('end', () => {
      if (tooBig) return send(413, { error: 'payload_too_large' });
      let parsed;
      try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch (e) { return send(400, { error: 'invalid_json' }); }
      const v = validateLead(parsed);
      if (!v.ok) return send(400, { error: 'validation_failed', fields: v.errors });
      const duplicate = store.findByWhatsapp(v.value.whatsapp).length > 0;
      const record = Object.assign({}, v.value, {
        id: 'calc-lead-' + (++seq),
        receivedAt: new Date().toISOString(),
        source: 'food-cost-calculator'
      });
      store.add(record);
      return send(201, { ok: true, id: record.id, duplicate, receivedAt: record.receivedAt });
    });
  });
}

module.exports = { createLeadsServer, createMemoryStore, createFileStore, validateLead, normaliseWhatsapp };
