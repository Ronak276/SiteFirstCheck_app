import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { ChecklistItem } from "@/types"
import { MOCK_DAILY_CHECKLIST_ITEMS } from "@/data/mockData"

export const checklistService = {
  /**
   * Fetch site-specific dynamic checklist items from Supabase.
   * If the active jobsite has a custom checklist, returns it.
   * Otherwise falls back to the Global Template, then to local default items.
   */
  async fetchChecklistForJob(jobsiteId: string): Promise<ChecklistItem[]> {
    if (!isSupabaseConfigured || !jobsiteId) {
      return MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
        ...item,
        status: "unanswered",
        notes: undefined,
        photoUri: undefined,
      }))
    }

    try {
      // 1. Check if the site has custom checklist configured
      const { data: siteData, error: siteErr } = await supabase
        .from("jobsites")
        .select("emergency_hospital")
        .eq("id", jobsiteId)
        .maybeSingle()

      if (!siteErr && siteData && (siteData as any).emergency_hospital?.customChecklist?.length > 0) {
        return (siteData as any).emergency_hospital.customChecklist.map((item: ChecklistItem) => ({
          ...item,
          status: "unanswered",
          notes: undefined,
          photoUri: undefined,
        }))
      }

      // 2. Fall back to Global Default Template in Supabase
      const { data: globalData, error: globalErr } = await supabase
        .from("jobsites")
        .select("emergency_hospital")
        .eq("id", "global-checklist-template")
        .maybeSingle()

      if (!globalErr && globalData && (globalData as any).emergency_hospital?.customChecklist?.length > 0) {
        return (globalData as any).emergency_hospital.customChecklist.map((item: ChecklistItem) => ({
          ...item,
          status: "unanswered",
          notes: undefined,
          photoUri: undefined,
        }))
      }

      // 3. Fallback to standard mock items
      return MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
        ...item,
        status: "unanswered",
        notes: undefined,
        photoUri: undefined,
      }))
    } catch (err) {
      console.warn("[checklistService] Error loading dynamic checklist:", err)
      return MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
        ...item,
        status: "unanswered",
        notes: undefined,
        photoUri: undefined,
      }))
    }
  },
}
