import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { JobSite } from "@/types"
import { MOCK_JOBSITES } from "@/data/mockData"

export const jobsitesService = {
  async fetchAll(): Promise<JobSite[]> {
    if (!isSupabaseConfigured) return MOCK_JOBSITES
    try {
      const { data, error } = await supabase
        .from("jobsites")
        .select("*")
        .order("created_at", { ascending: false })

      if (error || !data || data.length === 0) {
        return MOCK_JOBSITES
      }

      return data.map((row: any) => ({
        id: row.id,
        name: row.name,
        jobNumber: row.job_number,
        address: row.address || "",
        cityStateZip: row.city_state_zip || "",
        superintendent: row.superintendent || "",
        superPhone: row.super_phone || "",
        gcCompany: row.gc_company || "",
        gcContact: row.gc_contact || "",
        gcPhone: row.gc_phone || "",
        gcEmail: row.gc_email || "",
        trade: row.trade || "General Construction",
        status: (row.status || "active") as any,
        emergencyHospital: row.emergency_hospital || {},
        urgentCare: row.urgent_care || {},
        musterPoint: row.muster_point || "",
        utilityEmergency: row.utility_emergency || "",
        activeCrewCount: row.active_crew_count || 0,
      }))
    } catch (err) {
      console.error("[jobsitesService] Error fetching jobsites:", err)
      return MOCK_JOBSITES
    }
  },

  async insertJobsite(site: JobSite): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const { error } = await supabase.from("jobsites").upsert({
        id: site.id,
        name: site.name,
        job_number: site.jobNumber,
        address: site.address,
        city_state_zip: site.cityStateZip,
        superintendent: site.superintendent,
        super_phone: site.superPhone,
        gc_company: site.gcCompany,
        gc_contact: site.gcContact,
        gc_phone: site.gcPhone,
        gc_email: site.gcEmail,
        trade: site.trade,
        status: site.status,
        emergency_hospital: site.emergencyHospital,
        urgent_care: site.urgentCare,
        muster_point: site.musterPoint,
        utility_emergency: site.utilityEmergency,
        active_crew_count: site.activeCrewCount,
      })
      if (error) {
        console.error("[jobsitesService] Insert error:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[jobsitesService] Error inserting jobsite:", err)
      return false
    }
  },
}
