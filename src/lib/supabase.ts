console.log("[DEBUG] supabase configured:", Boolean(import.meta.env.VITE_SUPABASE_URL), Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY))
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ""
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ""

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes("your-project")
)

if (!isSupabaseConfigured) {
  console.warn(
    "[Supabase] Warning: Missing or invalid Supabase credentials in environment variables."
  )
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)
