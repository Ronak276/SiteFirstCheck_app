-- ==============================================================================
-- Migration: Customer COI Requests Module (ACORD 25)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.coi_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id TEXT,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  job_site_id TEXT,
  job_site_name TEXT NOT NULL,
  job_number TEXT DEFAULT '',
  requested_by_user_id UUID,
  requested_by_name TEXT NOT NULL DEFAULT 'Foreman',
  requested_by_role TEXT NOT NULL DEFAULT 'foreman',
  holder_name TEXT NOT NULL,
  holder_address TEXT NOT NULL,
  holder_contact_name TEXT DEFAULT '',
  holder_email TEXT NOT NULL,
  cc_emails TEXT[] NOT NULL DEFAULT '{}',
  coverages_requested JSONB NOT NULL DEFAULT '{"gl": true, "wc": true, "auto": true, "umbrella": true}'::jsonb,
  special_endorsements JSONB NOT NULL DEFAULT '{"additional_insured": true, "waiver_subrogation": true, "primary_non_contributory": true}'::jsonb,
  urgency TEXT NOT NULL DEFAULT 'normal', -- 'normal' | 'crew_stopped'
  notes TEXT DEFAULT '',
  contract_doc_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending_underwriter', -- 'pending_underwriter' | 'in_review' | 'issued' | 'rejected'
  underwriter_notes TEXT,
  issued_coi_url TEXT,
  issued_by_name TEXT,
  issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexing for fast queries
CREATE INDEX IF NOT EXISTS idx_coi_requests_jobsite ON public.coi_requests(job_site_id);
CREATE INDEX IF NOT EXISTS idx_coi_requests_status ON public.coi_requests(status);
CREATE INDEX IF NOT EXISTS idx_coi_requests_created ON public.coi_requests(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.coi_requests ENABLE ROW LEVEL SECURITY;

-- Allow public access for anon & authenticated during development/pilot
CREATE POLICY "Allow public select on coi_requests" ON public.coi_requests FOR SELECT USING (true);
CREATE POLICY "Allow public insert on coi_requests" ON public.coi_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on coi_requests" ON public.coi_requests FOR UPDATE USING (true);
CREATE POLICY "Allow public delete on coi_requests" ON public.coi_requests FOR DELETE USING (true);

