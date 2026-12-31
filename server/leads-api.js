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
 * Accepted aliases / extra fields (2026-11-30 fix-pass completion):
 *   phone            -> alias of whatsapp
 *   business_type    -> optional business type (also businessType), stored
 *                       board-style as business_type (cf. board field `niche`)
 *   source           -> optional caller-supplied source tag; defaults to
 *                       'food-cost-calculator'
 *   inputs           -> optional calculator-inputs snapshot (also
 *                       calculator_inputs): plain object, scalar values only,
 *                       <= 20 keys; stored verbatim for follow-up context
 *
 * Storage: the store interface is { add(record) -> record, findByWhatsapp(n) }.
 * Production target is PostgreSQL (see schema.sql, table calculator_leads);
 * until hosting exists, the default store is append-only JSONL
 * (createJsonlStore — one JSON record per line, matching the leads-board
 * JSON/JSONL convention) so the endpoint is runnable and testable anywhere
 * Node runs. createFileStore (whole-file JSON array) is kept for compat.
 *
 * CORS: the calculator page is hosted on a different origin (GitHub Pages)
 * than any future API host, so responses carry Access-Control-Allow-Origin: *
 * and OPTIONS preflight is answered. The endpoint stores leads only; it
 * returns no lead data, so a wildcard origin exposes nothing.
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

function cleanShortString(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  if (!s || s.length > max) return null;
  return s;
}

function cleanInputs(v) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'object' || Array.isArray(v)) return undefined; // invalid
  const keys = Object.keys(v);
  if (keys.length > 20) return undefined;
  const out = {};
  for (const k of keys) {
    if (!/^[A-Za-z0-9_ -]{1,40}$/.test(k)) return undefined;
    const val = v[k];
    if (typeof val === 'number' && Number.isFinite(val)) out[k] = val;
    else if (typeof val === 'boolean') out[k] = val;
    else if (typeof val === 'string' && val.length <= 80) out[k] = val;
    else return undefined;
  }
  return out;
}

function validateLead(input) {
  const errors = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: { body: 'JSON object required' } };
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const business = typeof input.business === 'string' ? input.business.trim() : '';
  const whatsapp = normaliseWhatsapp(input.whatsapp !== undefined ? input.whatsapp : input.phone);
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
  let business_type = null;
  const rawType = input.business_type !== undefined ? input.business_type : input.businessType;
  if (rawType !== undefined && rawType !== null) {
    business_type = cleanShortString(rawType, 60);
    if (!business_type) errors.business_type = 'business_type must be a string of 1-60 characters';
  }
  let source = 'food-cost-calculator';
  if (input.source !== undefined && input.source !== null) {
    source = cleanShortString(input.source, 80);
    if (!source) errors.source = 'source must be a string of 1-80 characters';
  }
  const inputs = cleanInputs(input.inputs !== undefined ? input.inputs : input.calculator_inputs);
  if (inputs === undefined) errors.inputs = 'inputs must be a plain object of up to 20 scalar values';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, business, whatsapp, estimate, business_type, source, inputs } };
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

/* Append-only JSONL store: one JSON record per line (leads-board convention).
 * Existing lines are loaded on start so duplicate checks and /health counts
 * survive restarts; add() only ever appends, never rewrites. */
function createJsonlStore(file) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  let rows = [];
  if (fs.existsSync(file)) {
    rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)
      .map(line => { try { return JSON.parse(line); } catch (e) { return null; } })
      .filter(Boolean);
  }
  return {
    rows,
    add(record) {
      rows.push(record);
      fs.appendFileSync(file, JSON.stringify(record) + '\n');
      return record;
    },
    findByWhatsapp(n) { return rows.filter(r => r.whatsapp === n); }
  };
}

function createLeadsServer(store) {
  let seq = store.rows.length;
  return http.createServer((req, res) => {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    const send = (code, obj) => {
      const body = JSON.stringify(obj);
      res.writeHead(code, Object.assign({ 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, cors));
      res.end(body);
    };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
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
        receivedAt: new Date().toISOString()
      });
      store.add(record);
      return send(201, { ok: true, id: record.id, duplicate, receivedAt: record.receivedAt });
    });
  });
}

module.exports = { createLeadsServer, createMemoryStore, createFileStore, createJsonlStore, validateLead, normaliseWhatsapp };
