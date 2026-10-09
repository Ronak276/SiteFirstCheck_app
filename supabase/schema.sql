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

-- 4. Workers / Crew Table
CREATE TABLE IF NOT EXISTS public.workers (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL DEFAULT 'Titan Concrete & Masonry Contractors LLC',
  job_site_id TEXT REFERENCES public.jobsites(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  role TEXT,
  trade TEXT,
  phone TEXT,
  active BOOLEAN DEFAULT true,
  certifications JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Submissions Table (Daily Checklist, Toolbox Talk, Near Miss, JHA, Claims, COI)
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

-- 6. Equipment Fleet Table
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

-- 7. Permissions and Row Level Security (RLS) Configuration
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobsites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_fleet ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Allow authenticated users to read profiles" ON public.profiles;
CREATE POLICY "Allow authenticated users to read profiles"
  ON public.profiles FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "Allow users to insert their profile" ON public.profiles;
CREATE POLICY "Allow users to insert their profile"
  ON public.profiles FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow users to update own profile" ON public.profiles;
CREATE POLICY "Allow users to update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated, anon
  USING (true);

-- Allow authenticated and anon users full read/write access to jobsites, workers, submissions, equipment
DROP POLICY IF EXISTS "Allow access to jobsites" ON public.jobsites;
CREATE POLICY "Allow access to jobsites"
  ON public.jobsites FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow access to workers" ON public.workers;
CREATE POLICY "Allow access to workers"
  ON public.workers FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);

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

-- Optional: Fix any scan error columns in auth.users if previously corrupted
DO $$
BEGIN
  UPDATE auth.users SET confirmation_token = '' WHERE confirmation_token IS NULL;
  UPDATE auth.users SET recovery_token = '' WHERE recovery_token IS NULL;
  UPDATE auth.users SET email_change_token_new = '' WHERE email_change_token_new IS NULL;
  UPDATE auth.users SET email_change = '' WHERE email_change IS NULL;
EXCEPTION WHEN OTHERS THEN
  -- ignore if columns do not exist
  NULL;
END $$;
