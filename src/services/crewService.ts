import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { Worker } from "@/types"

const DEFAULT_TRADES = [
  "Journeyman Carpenter",
  "Concrete Finisher",
  "Ironworker / Rigger",
  "Scaffold Erector",
  "Crane / Heavy Operator",
  "Apprentice Laborer",
  "Electrician",
  "Welder / Fabricator",
  "Mason / Bricklayer",
]

const STARTER_WORKERS: Worker[] = [
  {
    id: "w-01",
    name: "Carlos Mendez",
    role: "Journeyman Concrete Finisher",
    phone: "(213) 555-4011",
    trade: "Concrete & Masonry",
    jobSiteId: "job-101",
    active: true,
    documentUrl: null,
    certifications: [
      { name: "OSHA 30 Construction", issuedDate: "2024-03-15", expiresDate: "2027-03-15", status: "valid" },
      { name: "First Aid & CPR/AED", issuedDate: "2025-05-10", expiresDate: "2027-05-10", status: "valid" },
      { name: "Rough Terrain Forklift (Telehandler)", issuedDate: "2023-10-20", expiresDate: "2026-10-20", status: "expiring_soon" },
    ],
  },
  {
    id: "w-02",
    name: "Jose Luis Ramirez",
    role: "Concrete Pump Operator",
    phone: "(323) 555-8912",
    trade: "Concrete & Masonry",
    jobSiteId: "job-101",
    active: true,
    documentUrl: null,
    certifications: [
      { name: "Concrete Pump Safety Certified (ACPA)", issuedDate: "2024-01-18", expiresDate: "2027-01-18", status: "valid" },
      { name: "OSHA 10 Construction", issuedDate: "2023-04-12", expiresDate: "2028-04-12", status: "valid" },
    ],
  },
  {
    id: "w-03",
    name: "Mateo Gutierrez",
    role: "Rebar & Formwork Specialist",
    phone: "(818) 555-2384",
    trade: "Concrete & Masonry",
    jobSiteId: "job-102",
    active: true,
    documentUrl: null,
    certifications: [
      { name: "Competent Person: Fall Protection", issuedDate: "2024-06-01", expiresDate: "2026-06-01", status: "expiring_soon" },
      { name: "OSHA 30 Construction", issuedDate: "2023-08-11", expiresDate: "2026-08-11", status: "valid" },
    ],
  },
  {
    id: "w-04",
    name: "Hector Morales",
    role: "Journeyman Carpenter / Scaffold Erector",
    phone: "(626) 555-7193",
    trade: "Concrete & Masonry",
    jobSiteId: "job-102",
    active: true,
    documentUrl: null,
    certifications: [
      { name: "OSHA 10 Construction", issuedDate: "2024-09-05", expiresDate: "2029-09-05", status: "valid" },
      { name: "Aerial Boom & Scissor Lift", issuedDate: "2023-11-12", expiresDate: "2026-11-12", status: "valid" },
    ],
  },
]

export const crewService = {
  /**
   * Fetch all crew workers for a specific company from Supabase.
   * If companyName is passed, it only returns workers belonging to that company.
   * Returns empty array if none exist yet.
   */
  async fetchAll(companyName?: string): Promise<Worker[]> {
    if (!isSupabaseConfigured) return []
    try {
      let query = supabase
        .from("workers")
        .select("*")
        .order("name", { ascending: true })

      if (companyName && companyName.trim()) {
        query = query.eq("company_name", companyName.trim())
      }

      const { data, error } = await query

      if (error) {
        console.warn("[crewService] Fetch notice:", error.message)
        return []
      }

      if (!data || data.length === 0) {
        return []
      }

      return data.map((row: any) => ({
        id: row.id,
        name: row.name,
        role: row.role || "Worker",
        phone: row.phone || "",
        trade: row.trade || "General",
        companyName: row.company_name || null,
        jobSiteId: row.job_site_id || null,
        active: Boolean(row.active),
        documentUrl: row.document_url || null,
        certifications: row.certifications || [],
      }))
    } catch (err) {
      console.error("[crewService] Error fetching crew:", err)
      return []
    }
  },

  /**
   * Seeds starter crew workers into Supabase
   */
  async seedDefaultWorkers(companyName: string = "Titan Concrete & Masonry Contractors LLC"): Promise<void> {
    if (!isSupabaseConfigured) return
    try {
      const rows = STARTER_WORKERS.map((w) => ({
        id: w.id,
        company_name: companyName,
        job_site_id: w.jobSiteId || "job-101",
        name: w.name,
        role: w.role,
        trade: w.trade,
        phone: w.phone,
        active: w.active,
        certifications: w.certifications,
      }))
      const { error } = await supabase.from("workers").upsert(rows, { onConflict: "id" })
      if (error) {
        console.error("[crewService] Seed failed:", error.message)
      }
    } catch (e) {
      console.error("[crewService] Seeding error:", e)
    }
  },

  /**
   * Insert or update a worker in Supabase public.workers table
   */
  async insertWorker(worker: Worker, companyName?: string): Promise<boolean> {
    if (!isSupabaseConfigured) return true
    try {
      const payload: any = {
        id: worker.id,
        company_name: companyName || worker.companyName || "Titan Concrete & Masonry Contractors LLC",
        name: worker.name,
        role: worker.role,
        trade: worker.trade,
        job_site_id: worker.jobSiteId,
        phone: worker.phone,
        active: worker.active,
        certifications: worker.certifications || [],
      }
      if (worker.documentUrl) {
        payload.document_url = worker.documentUrl
      }
      const { error } = await supabase.from("workers").upsert(payload, { onConflict: "id" })
      if (error) {
        // If error is missing document_url column, retry without it
        if (error.message?.includes("document_url")) {
          delete payload.document_url
          const retry = await supabase.from("workers").upsert(payload, { onConflict: "id" })
          if (!retry.error) return true
        }
        console.warn("[crewService] Insert worker warning (fallback to local state):", error.message)
        return false
      }
      return true
    } catch (err) {
      console.warn("[crewService] Warning adding worker to cloud (fallback to local state):", err)
      return false
    }
  },

  /**
   * Bulk insert workers into Supabase public.workers table
   */
  async bulkInsertWorkers(workers: Worker[], companyName?: string): Promise<{ count: number; error?: string }> {
    if (!isSupabaseConfigured) return { count: workers.length }
    try {
      const rows = workers.map((w) => ({
        id: w.id,
        company_name: companyName || w.companyName || "Titan Concrete & Masonry Contractors LLC",
        name: w.name,
        role: w.role,
        trade: w.trade,
        job_site_id: w.jobSiteId || "job-101",
        phone: w.phone || "",
        active: w.active !== false,
        document_url: w.documentUrl || null,
        certifications: w.certifications || [],
      }))
      const { error } = await supabase.from("workers").upsert(rows, { onConflict: "id" })
      if (error) {
        console.error("[crewService] Bulk insert failed:", error.message)
        return { count: 0, error: error.message }
      }
      return { count: workers.length }
    } catch (err: any) {
      console.error("[crewService] Bulk insert error:", err)
      return { count: 0, error: err?.message || "Failed to import workers" }
    }
  },

  /**
   * Update an existing worker in Supabase public.workers table
   */
  async updateWorker(worker: Worker): Promise<boolean> {
    if (!isSupabaseConfigured) return true
    try {
      const payload: any = {
        name: worker.name,
        role: worker.role,
        trade: worker.trade,
        job_site_id: worker.jobSiteId,
        phone: worker.phone,
        active: worker.active,
        certifications: worker.certifications,
      }
      if (worker.documentUrl) {
        payload.document_url = worker.documentUrl
      }
      let { error } = await supabase.from("workers").update(payload).eq("id", worker.id)
      if (error && error.message?.includes("document_url")) {
        delete payload.document_url
        const retry = await supabase.from("workers").update(payload).eq("id", worker.id)
        error = retry.error
      }
      if (error) {
        console.error("[crewService] Update worker failed:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[crewService] Error updating worker:", err)
      return false
    }
  },

  /**
   * Delete a worker from Supabase public.workers table
   */
  async deleteWorker(workerId: string): Promise<boolean> {
    if (!isSupabaseConfigured) return true
    try {
      const { error } = await supabase.from("workers").delete().eq("id", workerId)
      if (error) {
        console.error("[crewService] Delete worker error:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[crewService] Error deleting worker:", err)
      return false
    }
  },

  /**
   * Fetch dynamic list of company trades from Supabase company_trades table
   */
  async fetchCompanyTrades(companyName: string): Promise<string[]> {
    if (!isSupabaseConfigured) return DEFAULT_TRADES
    try {
      const { data, error } = await supabase
        .from("company_trades")
        .select("trade_name")
        .eq("company_name", companyName)
        .order("trade_name", { ascending: true })

      if (error || !data || data.length === 0) {
        return DEFAULT_TRADES
      }

      const dbTrades = data.map((row: any) => row.trade_name)
      return Array.from(new Set([...DEFAULT_TRADES, ...dbTrades]))
    } catch (err) {
      console.warn("[crewService] Notice fetching trades:", err)
      return DEFAULT_TRADES
    }
  },

  /**
   * Save a newly created custom trade to Supabase company_trades table
   */
  async addCompanyTrade(companyName: string, tradeName: string): Promise<boolean> {
    if (!isSupabaseConfigured) return true
    try {
      const { error } = await supabase.from("company_trades").upsert(
        {
          company_name: companyName,
          trade_name: tradeName,
        },
        { onConflict: "company_name,trade_name" }
      )
      if (error) {
        console.warn("[crewService] Add trade notice:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.warn("[crewService] Error saving trade:", err)
      return false
    }
  },

  /**
   * Upload worker photo or certification document to Supabase Storage bucket 'worker-documents'
   * Returns the public or signed URL of the uploaded document.
   */
  async uploadWorkerDocument(workerId: string, file: File): Promise<string | null> {
    if (!isSupabaseConfigured) return file.name
    try {
      const bucketName = "worker-documents"

      // 1. Ensure bucket exists automatically, create if missing
      try {
        await supabase.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: 10485760, // 10MB limit
        })
      } catch {
        // Bucket might already exist or handled by RLS, proceed safely
      }

      const fileExt = file.name.split(".").pop() || "pdf"
      const fileName = `${workerId}_${Date.now()}.${fileExt}`
      const filePath = `certs/${fileName}`

      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        })

      if (error) {
        console.warn("[crewService] Storage upload notice:", error.message)
        return file.name
      }

      // Get public URL of the uploaded document
      const { data: urlData } = supabase.storage
        .from("worker-documents")
        .getPublicUrl(data.path)

      return urlData?.publicUrl || file.name
    } catch (err) {
      console.warn("[crewService] Error uploading file:", err)
      return file.name
    }
  },
}
