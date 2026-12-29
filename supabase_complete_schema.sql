-- ==============================================================================
-- COMPLETE SCHEMA FOR ALL 14 TABLES AND 7 STORAGE BUCKETS
-- ==============================================================================

-- 1. Profiles extra columns
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS company_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS language_preference TEXT DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS assigned_jobsites JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS toolbox_preferred_day TEXT,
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

-- 5. Companies Table
CREATE TABLE IF NOT EXISTS public.companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. FAQs Table
CREATE TABLE IF NOT EXISTS public.faqs (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Toolbox Topics Table (aligned with admin dashboard schema)
CREATE TABLE IF NOT EXISTS public.toolbox_topics (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  title_en TEXT NOT NULL DEFAULT '',
  title_es TEXT DEFAULT '',
  trade TEXT NOT NULL DEFAULT 'General Contractor',
  osha_standard TEXT DEFAULT '',
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  key_hazards JSONB NOT NULL DEFAULT '[]'::jsonb,
  discussion_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_action_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  assigned_companies JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_covered TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 8. COI Records Table
CREATE TABLE IF NOT EXISTS public.coi_records (
  id TEXT PRIMARY KEY,
  subcontractor_name TEXT,
  policy_number TEXT,
  expiration_date DATE,
  coverage_amount NUMERIC,
  status TEXT,
  document_url TEXT,
  data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.toolbox_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coi_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "support_tickets_all" ON public.support_tickets;
CREATE POLICY "support_tickets_all" ON public.support_tickets FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "support_ticket_messages_all" ON public.support_ticket_messages;
CREATE POLICY "support_ticket_messages_all" ON public.support_ticket_messages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "companies_all" ON public.companies;
CREATE POLICY "companies_all" ON public.companies FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "faqs_all" ON public.faqs;
CREATE POLICY "faqs_all" ON public.faqs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "toolbox_topics_all" ON public.toolbox_topics;
CREATE POLICY "toolbox_topics_all" ON public.toolbox_topics FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "coi_records_all" ON public.coi_records;
CREATE POLICY "coi_records_all" ON public.coi_records FOR ALL USING (true) WITH CHECK (true);

-- 9. CREATE ALL 7 STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('coi-docs', 'coi-docs', true),
  ('coi-documents', 'coi-documents', true),
  ('safety-attachments', 'safety-attachments', true),
  ('incident-photos', 'incident-photos', true),
  ('safety-checklists', 'safety-checklists', true),
  ('toolbox-talks', 'toolbox-talks', true),
  ('worker-documents', 'worker-documents', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage public access policy
DROP POLICY IF EXISTS "public_storage_read_all" ON storage.objects;
CREATE POLICY "public_storage_read_all" ON storage.objects FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_storage_insert_all" ON storage.objects;
CREATE POLICY "public_storage_insert_all" ON storage.objects FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "public_storage_update_all" ON storage.objects;
CREATE POLICY "public_storage_update_all" ON storage.objects FOR UPDATE USING (true);

