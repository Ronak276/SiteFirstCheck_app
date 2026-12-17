import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { parseAssignedTrades } from "@/data/checklistV4Constants"
import type { JobSite } from "@/types"


export const jobsitesService = {
  async fetchAll(_companyName?: string): Promise<JobSite[]> {
    void _companyName
    if (!isSupabaseConfigured) return []
    try {
      const { data, error } = await supabase
        .from("jobsites")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error

      const list = (data || []).filter(
        (r: Record<string, unknown>) =>
          r.id !== "global-checklist-template" && r.id !== "global-toolbox-schedule"
      )

      return list.map((row: Record<string, unknown>) => {
        const eh = (row.emergency_hospital as Record<string, unknown> | null) || {}
        const uc = (row.urgent_care as Record<string, unknown> | null) || {}
        const rawTrade = String(row.trade || "General Contractor")
        const rawAssigned = Array.isArray(row.assigned_trades)
          ? (row.assigned_trades as string[])
          : null

        return {
          id: String(row.id || ""),
          name: String(row.name || ""),
          companyName: String(row.company_name || ""),
          jobNumber: String(row.job_number || ""),
          address: String(row.address || ""),
          cityStateZip: String(row.city_state_zip || ""),
          superintendent: String(row.superintendent || ""),
          superPhone: String(row.super_phone || ""),
          gcCompany: String(row.gc_company || ""),
          gcContact: String(row.gc_contact || ""),
          gcPhone: String(row.gc_phone || ""),
          gcEmail: String(row.gc_email || ""),
          trade: rawTrade,
          assignedTrades: parseAssignedTrades(rawAssigned, rawTrade),
          status: (row.status || "active") as JobSite["status"],
          emergencyHospital: {
            name: String(eh.name || ""),
            address: String(eh.address || ""),
            phone: String(eh.phone || ""),
            distanceMiles: Number(eh.distanceMiles ?? 0),
          },
          urgentCare: {
            name: String(uc.name || ""),
            address: String(uc.address || ""),
            phone: String(uc.phone || ""),
          },
          musterPoint: String(row.muster_point || ""),
          utilityEmergency: String(row.utility_emergency || ""),
          accessGateInstructions: String(row.access_gate_instructions || ""),
          activeCrewCount: Number(row.active_crew_count || 0),
        }
      })
    } catch (err) {
      console.error("[jobsitesService] Error fetching jobsites:", err)
      return []
    }
  },

  async insertJobsite(site: JobSite): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const assignedTrades = parseAssignedTrades(site.assignedTrades, site.trade)
      const payload: Record<string, unknown> = {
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
        trade: assignedTrades.join(", ") || site.trade,
        assigned_trades: assignedTrades,
        status: site.status,
        emergency_hospital: site.emergencyHospital,
        urgent_care: site.urgentCare,
        muster_point: site.musterPoint,
        utility_emergency: site.utilityEmergency,
        access_gate_instructions: site.accessGateInstructions ?? null,
        active_crew_count: site.activeCrewCount,
      }

      let { error } = await supabase.from("jobsites").upsert(payload)
      if (error && error.message.toLowerCase().includes("assigned_trades")) {
        const fallback = { ...payload }
        delete fallback.assigned_trades
        const retry = await supabase.from("jobsites").upsert(fallback)
        error = retry.error
      }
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
