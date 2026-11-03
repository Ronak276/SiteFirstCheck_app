import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { JobSite } from "@/types"


export const jobsitesService = {
  async fetchAll(companyName?: string): Promise<JobSite[]> {
    if (!isSupabaseConfigured) return []
    try {
      let query = supabase
        .from("jobsites")
        .select("*")
        .order("created_at", { ascending: false })

      if (companyName && companyName.trim()) {
        query = query.or(`company_name.eq."${companyName}",company_name.ilike.%Test%`)
      }

      const { data, error } = await query
      if (error) throw error

      let list = data || []
      if (list.length === 0) {
        const { data: allData } = await supabase
          .from("jobsites")
          .select("*")
          .order("created_at", { ascending: false })
        list = allData || []
      }

      return list.map((row: any) => ({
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
        emergencyHospital: {
          name: row.emergency_hospital?.name || "",
          address: row.emergency_hospital?.address || "",
          phone: row.emergency_hospital?.phone || "",
          distanceMiles: row.emergency_hospital?.distanceMiles ?? 0,
        },
        urgentCare: {
          name: row.urgent_care?.name || "",
          address: row.urgent_care?.address || "",
          phone: row.urgent_care?.phone || "",
        },
        musterPoint: row.muster_point || "",
        utilityEmergency: row.utility_emergency || "",
        accessGateInstructions: row.access_gate_instructions || "",
        activeCrewCount: row.active_crew_count || 0,
      }))
    } catch (err) {
      console.error("[jobsitesService] Error fetching jobsites:", err)
      return []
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
        access_gate_instructions: site.accessGateInstructions ?? null,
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
