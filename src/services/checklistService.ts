import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type {
  ChecklistItem,
  JobsiteSetupItemState,
  JobsiteTradeAssignment,
} from "@/types"
import { MOCK_DAILY_CHECKLIST_ITEMS } from "@/data/mockData"
import { filterDailyChecklistItemsForToday } from "@/data/checklistV4Constants"
import { checklistV4Service } from "@/services/checklistV4Service"

export interface V4ChecklistBundle {
  templates: ChecklistItem[]
  tradeAssignments: JobsiteTradeAssignment[]
  setupStates: JobsiteSetupItemState[]
  dailyItems: ChecklistItem[]
  isV4Site: boolean
}

function resetItemResponses(items: ChecklistItem[]): ChecklistItem[] {
  return items.map((item) => ({
    ...item,
    status: "unanswered",
    notes: undefined,
    photoUri: undefined,
  }))
}

export const checklistService = {
  /**
   * Fetch site-specific dynamic checklist items from Supabase.
   * Prefers V4 checklist_templates filtered by active trades; falls back to customChecklist / Global Template / MOCK items.
   */
  async fetchChecklistForJob(
    jobsiteId: string,
    assignedTrades?: string[] | null,
    legacyTrade?: string | null
  ): Promise<ChecklistItem[]> {
    const bundle = await this.fetchV4BundleForJob(
      jobsiteId,
      assignedTrades,
      legacyTrade
    )
    return bundle.dailyItems
  },

  /**
   * Loads full V4 bundle (templates, trade assignments, setup item states, and today's filtered daily checks).
   */
  async fetchV4BundleForJob(
    jobsiteId: string,
    assignedTrades?: string[] | null,
    legacyTrade?: string | null
  ): Promise<V4ChecklistBundle> {
    if (!isSupabaseConfigured || !jobsiteId) {
      return {
        templates: [],
        tradeAssignments: [],
        setupStates: [],
        dailyItems: resetItemResponses(MOCK_DAILY_CHECKLIST_ITEMS),
        isV4Site: false,
      }
    }

    try {
      // 1. Try V4 Trade Templates first
      const templates = await checklistV4Service.fetchTemplatesForJobsite(
        jobsiteId,
        assignedTrades,
        legacyTrade
      )

      if (templates.length > 0) {
        const [tradeAssignments, setupStates] = await Promise.all([
          checklistV4Service.fetchJobsiteTrades(
            jobsiteId,
            assignedTrades,
            legacyTrade,
            templates
          ),
          checklistV4Service.fetchSetupStates(jobsiteId),
        ])

        const filtered = filterDailyChecklistItemsForToday(
          templates,
          tradeAssignments,
          setupStates
        )

        return {
          templates,
          tradeAssignments,
          setupStates,
          dailyItems: resetItemResponses(filtered.items),
          isV4Site: true,
        }
      }

      // 2. Legacy customChecklist on active jobsite
      const { data: siteData, error: siteErr } = await supabase
        .from("jobsites")
        .select("emergency_hospital")
        .eq("id", jobsiteId)
        .maybeSingle()

      const siteCustom = (siteData as { emergency_hospital?: { customChecklist?: ChecklistItem[] } } | null)
        ?.emergency_hospital?.customChecklist
      if (!siteErr && Array.isArray(siteCustom) && siteCustom.length > 0) {
        return {
          templates: siteCustom,
          tradeAssignments: [],
          setupStates: [],
          dailyItems: resetItemResponses(siteCustom),
          isV4Site: false,
        }
      }

      // 3. Global Default Template fallback
      const { data: globalData, error: globalErr } = await supabase
        .from("jobsites")
        .select("emergency_hospital")
        .eq("id", "global-checklist-template")
        .maybeSingle()

      const globalCustom = (globalData as { emergency_hospital?: { customChecklist?: ChecklistItem[] } } | null)
        ?.emergency_hospital?.customChecklist
      if (!globalErr && Array.isArray(globalCustom) && globalCustom.length > 0) {
        return {
          templates: globalCustom,
          tradeAssignments: [],
          setupStates: [],
          dailyItems: resetItemResponses(globalCustom),
          isV4Site: false,
        }
      }

      return {
        templates: MOCK_DAILY_CHECKLIST_ITEMS,
        tradeAssignments: [],
        setupStates: [],
        dailyItems: resetItemResponses(MOCK_DAILY_CHECKLIST_ITEMS),
        isV4Site: false,
      }
    } catch (err) {
      console.warn("[checklistService] Error loading dynamic checklist:", err)
      return {
        templates: MOCK_DAILY_CHECKLIST_ITEMS,
        tradeAssignments: [],
        setupStates: [],
        dailyItems: resetItemResponses(MOCK_DAILY_CHECKLIST_ITEMS),
        isV4Site: false,
      }
    }
  },
}
