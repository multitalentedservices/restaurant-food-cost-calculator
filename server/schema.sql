-- Production storage for POST /v1/calculator/leads (docs/architecture.md).
-- PostgreSQL. Apply at hosting time; the API's store interface maps 1:1.
CREATE TABLE IF NOT EXISTS calculator_leads (
  id            TEXT PRIMARY KEY,               -- 'calc-lead-<seq>' issued by the API
  name          TEXT NOT NULL,
  business      TEXT NOT NULL,
  whatsapp      TEXT NOT NULL,                  -- normalised +92 form
  estimate_monthly INTEGER,                     -- estimate.totalMonthly (PKR), nullable
  estimate_yearly  INTEGER,                     -- estimate.yearly (PKR), nullable
  business_type TEXT,                           -- optional business_type (board `niche` analogue)
  inputs        JSONB,                          -- optional calculator-inputs snapshot
  source        TEXT NOT NULL DEFAULT 'food-cost-calculator',
  received_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_calculator_leads_whatsapp ON calculator_leads (whatsapp);
CREATE INDEX IF NOT EXISTS idx_calculator_leads_received ON calculator_leads (received_at);
