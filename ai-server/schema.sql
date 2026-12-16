CREATE TABLE IF NOT EXISTS tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS credentials (
  digest text PRIMARY KEY,
  tenant uuid NOT NULL REFERENCES tenants,
  actor text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('billing','receipts','read','lab')),
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS invoices (
  tenant uuid NOT NULL REFERENCES tenants,
  number text NOT NULL,
  recipient text NOT NULL,
  pdf bytea NOT NULL,
  total bigint NOT NULL CHECK (total > 0),
  paid bigint NOT NULL DEFAULT 0 CHECK (paid BETWEEN 0 AND total),
  due date NOT NULL,
  scheduled timestamptz NOT NULL,
  checked timestamptz,
  paused boolean NOT NULL DEFAULT false,
  PRIMARY KEY (tenant, number)
);
CREATE TABLE IF NOT EXISTS deliveries (
  tenant uuid NOT NULL,
  number text NOT NULL,
  stage integer NOT NULL CHECK (stage IN (0,1,7)),
  state text NOT NULL CHECK (state IN ('claimed','accepted','review','cancelled')),
  created timestamptz NOT NULL DEFAULT now(),
  updated timestamptz NOT NULL DEFAULT now(),
  message_id uuid NOT NULL DEFAULT gen_random_uuid(),
  PRIMARY KEY (tenant, number, stage),
  FOREIGN KEY (tenant, number) REFERENCES invoices
);
CREATE INDEX IF NOT EXISTS scheduled_invoices ON invoices (scheduled) WHERE NOT paused AND paid < total;
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant uuid NOT NULL REFERENCES tenants,
  state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','done','error')),
  created timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant uuid NOT NULL REFERENCES tenants,
  actor text NOT NULL,
  number text NOT NULL,
  action text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
