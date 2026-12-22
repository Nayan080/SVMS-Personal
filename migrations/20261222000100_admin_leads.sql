BEGIN;

CREATE TABLE public.admin_leads (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  company text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT 'Unassigned' CHECK (region IN ('India', 'Australia', 'Unassigned')),
  message text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  total_offices integer CHECK (total_offices BETWEEN 1 AND 10000),
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Scheduled', 'Converted', 'Closed')),
  notes text NOT NULL DEFAULT '',
  source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  submission_fingerprint text,
  delivery_state text CHECK (delivery_state IN ('pending', 'accepted', 'uncertain'))
);

CREATE INDEX admin_leads_created_at_idx ON public.admin_leads (created_at DESC, id DESC);
CREATE INDEX admin_leads_status_idx ON public.admin_leads (status);
ALTER TABLE public.admin_leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_leads FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.admin_leads TO service_role;

COMMIT;
