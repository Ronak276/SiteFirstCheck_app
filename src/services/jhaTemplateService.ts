import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { MOCK_JHA_TEMPLATES } from "@/data/mockData"

export interface DynamicJHATemplate {
  id: string
  activity: string
  trade: string
  oshaStandard?: string
  hazards: string[]
  requiredPPE: string[]
  controlMeasures: string[]
  status: "active" | "inactive"
  createdAt?: string
  updatedAt?: string
  createdBy?: string
}

export const jhaTemplateService = {
  /**
   * Fetch all JHA templates from Supabase
   */
  async fetchAll(): Promise<DynamicJHATemplate[]> {
    if (!isSupabaseConfigured) {
      return MOCK_JHA_TEMPLATES.map((t) => ({ ...t, status: "active" as const }))
    }

    try {
      const { data, error } = await supabase
        .from("submissions")
        .select("*")
        .eq("module_type", "jha_template")
        .order("created_at", { ascending: true })

      if (error || !data || data.length === 0) {
        return MOCK_JHA_TEMPLATES.map((t) => ({ ...t, status: "active" as const }))
      }

      const seenActivities = new Set<string>()
      const templates: DynamicJHATemplate[] = []

      for (const row of data) {
        const d = row.data || {}
        const activity = (d.activity || row.title || "").trim()
        if (!activity || seenActivities.has(activity.toLowerCase())) {
          continue
        }
        seenActivities.add(activity.toLowerCase())

        templates.push({
          id: row.id,
          activity,
          trade: d.trade || "Specialty Construction",
          oshaStandard: d.oshaStandard || "Cal/OSHA Title 8",
          hazards: Array.isArray(d.hazards) ? d.hazards : [],
          requiredPPE: Array.isArray(d.requiredPPE) ? d.requiredPPE : [],
          controlMeasures: Array.isArray(d.controlMeasures) ? d.controlMeasures : [],
          status: d.status === "inactive" ? "inactive" : "active",
          createdAt: row.created_at,
          updatedAt: d.updatedAt,
          createdBy: row.foreman_name,
        })
      }

      return templates
    } catch (err) {
      console.error("[jhaTemplateService] Error in fetchAll:", err)
      return MOCK_JHA_TEMPLATES.map((t) => ({ ...t, status: "active" as const }))
    }
  },

  /**
   * Fetch only active templates for mobile field crews
   */
  async fetchActive(): Promise<DynamicJHATemplate[]> {
    const all = await this.fetchAll()
    return all.filter((t) => t.status !== "inactive")
  },
}

