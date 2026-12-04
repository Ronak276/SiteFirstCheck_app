-- ==============================================================================
-- ADD MISSING COLUMNS & TABLES TO MATCH EXISTING PRODUCTION DATABASE
-- ==============================================================================

-- 1. Profiles extra columns
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS company_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS language_preference TEXT DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS assigned_jobsites JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 2. Jobsites extra columns
ALTER TABLE public.jobsites 
  ADD COLUMN IF NOT EXISTS access_gate_instructions TEXT;

-- 3. Support Tickets Table
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  ticket_number TEXT,
  subject TEXT,
  description TEXT,
  category TEXT,
  priority TEXT DEFAULT 'normal',
  status TEXT DEFAULT 'open',
  stage TEXT DEFAULT 'submitted',
  user_id TEXT,
  user_name TEXT,
  user_email TEXT,
  user_role TEXT,
  company_name TEXT,
  jobsite_name TEXT,
  assigned_to TEXT,
  resolution_notes TEXT,
  resolved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Support Ticket Messages Table
CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  ticket_id TEXT REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_name TEXT,
  sender_role TEXT,
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Ensure existing tables auto-generate IDs when omitted by clients
ALTER TABLE public.support_tickets
  ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE public.support_ticket_messages
  ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;

-- Enable RLS & Policies
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "support_tickets_all" ON public.support_tickets;
CREATE POLICY "support_tickets_all" ON public.support_tickets FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "support_ticket_messages_all" ON public.support_ticket_messages;
CREATE POLICY "support_ticket_messages_all" ON public.support_ticket_messages FOR ALL USING (true) WITH CHECK (true);

