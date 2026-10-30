-- ==============================================================================
-- Service Safety App - Supabase PostgreSQL Schema & Security Policies
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Profiles Table (Linked to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  company_name TEXT DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  role TEXT CHECK (role IN ('foreman', 'boss', 'super_admin')) DEFAULT 'foreman',
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger to auto-create profile record when a new user signs up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, company_name, role, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'New Member'),
    COALESCE(NEW.raw_user_meta_data->>'company_name', NEW.raw_user_meta_data->>'company', 'Titan Concrete & Masonry Contractors LLC'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'foreman'),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    company_name = EXCLUDED.company_name,
    role = EXCLUDED.role,
    phone = EXCLUDED.phone;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Jobsites Table
CREATE TABLE IF NOT EXISTS public.jobsites (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  job_number TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  address TEXT,
  city_state_zip TEXT,
  superintendent TEXT,
  super_phone TEXT,
  gc_company TEXT,
  gc_contact TEXT,
  gc_phone TEXT,
  gc_email TEXT,
  trade TEXT,
  status TEXT CHECK (status IN ('active', 'completed', 'paused')) DEFAULT 'active',
  emergency_hospital JSONB DEFAULT '{}'::jsonb,
  urgent_care JSONB DEFAULT '{}'::jsonb,
  muster_point TEXT,
  utility_emergency TEXT,
  active_crew_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Pre-seed starter jobsites
INSERT INTO public.jobsites (id, name, job_number, company_name, address, city_state_zip, superintendent, trade) VALUES
  ('job-101', 'Apex Tower Phase 2 - Downtown High-Rise', 'APX-2026-882', 'Titan Concrete & Masonry Contractors LLC', '450 South Grand Ave', 'Los Angeles, CA 90071', 'Marcus Vance', 'Concrete & Masonry'),
  ('job-102', 'Highland Commercial Plaza - Retail Expansion', 'HCP-2026-104', 'Titan Concrete & Masonry Contractors LLC', '1820 Highland Ave', 'Hollywood, CA 90028', 'Dave Kowalski', 'Concrete & Masonry'),
  ('job-103', 'Metro Transit Station Subgrade Vaults', 'MTA-2026-091', 'Titan Concrete & Masonry Contractors LLC', 'Wilshire / Rodeo Underground', 'Beverly Hills, CA 90212', 'Sarah Chen', 'Concrete & Masonry')
ON CONFLICT (id) DO NOTHING;

-- 4. Workers / Crew Table (With full document & cert support)
CREATE TABLE IF NOT EXISTS public.workers (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  job_site_id TEXT,
  name TEXT NOT NULL,
  role TEXT,
  trade TEXT,
  phone TEXT,
  active BOOLEAN DEFAULT true,
  document_url TEXT,
  certifications JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Drop foreign key constraint on workers(job_site_id) if it exists to allow floating pool & local demo jobsites
ALTER TABLE public.workers DROP CONSTRAINT IF EXISTS workers_job_site_id_fkey;

-- 5. Dynamic Company Trades Table (Allows custom trades to persist per company)
CREATE TABLE IF NOT EXISTS public.company_trades (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  trade_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(company_name, trade_name)
);

-- Pre-seed default trades
INSERT INTO public.company_trades (company_name, trade_name) VALUES
  ('Titan Concrete & Masonry Contractors LLC', 'Journeyman Carpenter'),
  ('Titan Concrete & Masonry Contractors LLC', 'Concrete Finisher'),
  ('Titan Concrete & Masonry Contractors LLC', 'Ironworker / Rigger'),
  ('Titan Concrete & Masonry Contractors LLC', 'Scaffold Erector'),
  ('Titan Concrete & Masonry Contractors LLC', 'Crane / Heavy Operator'),
  ('Titan Concrete & Masonry Contractors LLC', 'Apprentice Laborer'),
  ('Titan Concrete & Masonry Contractors LLC', 'Electrician'),
  ('Titan Concrete & Masonry Contractors LLC', 'Welder / Fabricator'),
  ('Titan Concrete & Masonry Contractors LLC', 'Mason / Bricklayer')
ON CONFLICT (company_name, trade_name) DO NOTHING;

-- Pre-seed starter crew workers
INSERT INTO public.workers (id, company_name, job_site_id, name, role, trade, phone, active, certifications) VALUES
  (
    'w-01',
    'Titan Concrete & Masonry Contractors LLC',
    'job-101',
    'Carlos Mendez',
    'Journeyman Concrete Finisher',
    'Concrete & Masonry',
    '(213) 555-4011',
    true,
    '[{"name":"OSHA 30 Construction","issuedDate":"2024-03-15","expiresDate":"2027-03-15","status":"valid"},{"name":"First Aid & CPR/AED","issuedDate":"2025-05-10","expiresDate":"2027-05-10","status":"valid"},{"name":"Rough Terrain Forklift (Telehandler)","issuedDate":"2023-10-20","expiresDate":"2026-10-20","status":"expiring_soon"}]'::jsonb
  ),
  (
    'w-02',
    'Titan Concrete & Masonry Contractors LLC',
    'job-101',
    'Jose Luis Ramirez',
    'Concrete Pump Operator',
    'Concrete & Masonry',
    '(323) 555-8912',
    true,
    '[{"name":"Concrete Pump Safety Certified (ACPA)","issuedDate":"2024-01-18","expiresDate":"2027-01-18","status":"valid"},{"name":"OSHA 10 Construction","issuedDate":"2023-04-12","expiresDate":"2028-04-12","status":"valid"}]'::jsonb
  ),
  (
    'w-03',
    'Titan Concrete & Masonry Contractors LLC',
    'job-101',
    'Mateo Gutierrez',
    'Rebar & Formwork Specialist',
    'Concrete & Masonry',
    '(818) 555-2384',
    true,
    '[{"name":"Competent Person: Fall Protection","issuedDate":"2024-06-01","expiresDate":"2026-06-01","status":"expiring_soon"},{"name":"OSHA 30 Construction","issuedDate":"2023-08-11","expiresDate":"2026-08-11","status":"valid"}]'::jsonb
  ),
  (
    'w-04',
    'Titan Concrete & Masonry Contractors LLC',
    'job-101',
    'Hector Morales',
    'Journeyman Carpenter / Scaffold Erector',
    'Concrete & Masonry',
    '(626) 555-7193',
    true,
    '[{"name":"OSHA 10 Construction","issuedDate":"2024-09-05","expiresDate":"2029-09-05","status":"valid"},{"name":"Aerial Boom & Scissor Lift","issuedDate":"2023-11-12","expiresDate":"2026-11-12","status":"valid"}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Submissions Table (Daily Checklist, Toolbox Talk, Near Miss, JHA, Claims, COI)
CREATE TABLE IF NOT EXISTS public.submissions (
  id TEXT PRIMARY KEY,
  module_type TEXT NOT NULL,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  foreman_name TEXT NOT NULL,
  foreman_email TEXT NOT NULL,
  job_site_id TEXT,
  job_site_name TEXT,
  sync_status TEXT DEFAULT 'synced',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  recipients JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Equipment Fleet Table
CREATE TABLE IF NOT EXISTS public.equipment_fleet (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  tag_number TEXT NOT NULL,
  equipment_type TEXT NOT NULL,
  make_model TEXT NOT NULL,
  serial_vin TEXT,
  job_site_id TEXT,
  operator_name TEXT,
  status TEXT DEFAULT 'operational',
  insurance_status TEXT DEFAULT 'verified',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Permissions and Row Level Security (RLS) Configuration
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobsites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_fleet ENABLE ROW LEVEL SECURITY;

-- Allow access policies
DROP POLICY IF EXISTS "Allow access to profiles" ON public.profiles;
CREATE POLICY "Allow access to profiles"
  ON public.profiles FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to jobsites" ON public.jobsites;
CREATE POLICY "Allow access to jobsites"
  ON public.jobsites FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to workers" ON public.workers;
CREATE POLICY "Allow access to workers"
  ON public.workers FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to company_trades" ON public.company_trades;
CREATE POLICY "Allow access to company_trades"
  ON public.company_trades FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to submissions" ON public.submissions;
CREATE POLICY "Allow access to submissions"
  ON public.submissions FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to equipment_fleet" ON public.equipment_fleet;
CREATE POLICY "Allow access to equipment_fleet"
  ON public.equipment_fleet FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON public.submissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_module_type ON public.submissions(module_type);
CREATE INDEX IF NOT EXISTS idx_submissions_job_site_id ON public.submissions(job_site_id);
CREATE INDEX IF NOT EXISTS idx_workers_job_site_id ON public.workers(job_site_id);
CREATE INDEX IF NOT EXISTS idx_company_trades_company ON public.company_trades(company_name);

-- 9. Add document_url column to workers table if not present
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS document_url TEXT;

-- 10. Supabase Storage: Worker Documents Bucket Setup
INSERT INTO storage.buckets (id, name, public)
VALUES ('worker-documents', 'worker-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for worker-documents
DROP POLICY IF EXISTS "Public worker documents access" ON storage.objects;
CREATE POLICY "Public worker documents access"
  ON storage.objects FOR ALL
  TO public
  USING (bucket_id = 'worker-documents')
  WITH CHECK (bucket_id = 'worker-documents');


-- 11. Dedicated Worker Daily Attendance Table
CREATE TABLE IF NOT EXISTS public.worker_attendance (
  id TEXT PRIMARY KEY,
  worker_id TEXT NOT NULL,
  worker_name TEXT NOT NULL,
  job_site_id TEXT,
  job_site_name TEXT,
  date DATE NOT NULL,
  status TEXT CHECK (status IN ('present', 'absent', 'late', 'half_day')) DEFAULT 'present',
  check_in_time TEXT,
  check_out_time TEXT,
  notes TEXT,
  marked_by TEXT,
  company_name TEXT DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(worker_id, date)
);

CREATE INDEX IF NOT EXISTS idx_worker_attendance_date ON public.worker_attendance(date DESC);
CREATE INDEX IF NOT EXISTS idx_worker_attendance_worker_id ON public.worker_attendance(worker_id);
CREATE INDEX IF NOT EXISTS idx_worker_attendance_job_site_id ON public.worker_attendance(job_site_id);

ALTER TABLE public.worker_attendance ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.worker_attendance TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Allow full access to worker_attendance" ON public.worker_attendance;
CREATE POLICY "Allow full access to worker_attendance"
  ON public.worker_attendance FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
