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

-- Platform keys are separate from existing machine credentials.
ALTER TABLE credentials DROP CONSTRAINT IF EXISTS credentials_scope_check;
ALTER TABLE credentials ADD CONSTRAINT credentials_scope_check
  CHECK (scope IN ('billing','receipts','read','lab','owner','member','admin'));

CREATE TABLE IF NOT EXISTS packages (
  product text NOT NULL,
  tier text NOT NULL,
  monthly_cents integer CHECK (monthly_cents >= 0),
  monthly_tasks integer NOT NULL CHECK (monthly_tasks > 0),
  PRIMARY KEY (product,tier)
);
INSERT INTO packages(product,tier,monthly_tasks)
SELECT product,tier,base * multiplier
FROM (VALUES ('kids',60),('office',150),('finance',100),('marketing',120),
             ('sales',130),('advanced',40),('enterprise',500)) p(product,base)
CROSS JOIN (VALUES ('core',1),('pro',4)) t(tier,multiplier)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS subscriptions (
  tenant uuid NOT NULL REFERENCES tenants,
  product text NOT NULL,
  tier text NOT NULL,
  state text NOT NULL CHECK (state IN ('requested','active','cancelled')),
  PRIMARY KEY (tenant,product),
  FOREIGN KEY (product,tier) REFERENCES packages
);
CREATE TABLE IF NOT EXISTS agent_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant uuid NOT NULL,
  product text NOT NULL,
  actor text NOT NULL,
  prompt text NOT NULL,
  state text NOT NULL CHECK (state IN ('pending','rejected','running','failed','returned')),
  model text, result text, tokens integer,
  created timestamptz NOT NULL DEFAULT now(),
  started timestamptz,
  FOREIGN KEY (tenant,product) REFERENCES subscriptions
);
CREATE INDEX IF NOT EXISTS task_activity ON agent_tasks(tenant,created DESC);
CREATE INDEX IF NOT EXISTS task_usage ON agent_tasks(tenant,product,started);

-- Store one household policy per tenant without names or birth dates.
CREATE TABLE IF NOT EXISTS learning_policy (
  tenant uuid PRIMARY KEY REFERENCES tenants,
  band text NOT NULL CHECK (band IN ('6-9','10-12','13-17')),
  enabled boolean NOT NULL DEFAULT false
);

-- Existing running/returned records and usage are preserved on upgrade.
ALTER TABLE agent_tasks DROP CONSTRAINT IF EXISTS agent_tasks_state_check;
ALTER TABLE agent_tasks ADD CONSTRAINT agent_tasks_state_check
  CHECK (state IN ('pending','rejected','queued','running','failed','returned','unknown'));
ALTER TABLE agent_tasks
  ADD COLUMN IF NOT EXISTS binding text,
  ADD COLUMN IF NOT EXISTS destination text,
  ADD COLUMN IF NOT EXISTS pool text,
  ADD COLUMN IF NOT EXISTS approved_by text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS finished timestamptz,
  ADD COLUMN IF NOT EXISTS failure text;
CREATE INDEX IF NOT EXISTS agent_queue ON agent_tasks(pool,approved_at,id) WHERE state='queued';
CREATE INDEX IF NOT EXISTS agent_running ON agent_tasks(pool,started) WHERE state='running';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS requested_tier text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='subscriptions'::regclass
                 AND conname='requested_plan') THEN
    ALTER TABLE subscriptions ADD CONSTRAINT requested_plan
      FOREIGN KEY (product,requested_tier) REFERENCES packages;
  END IF;
END $$;
