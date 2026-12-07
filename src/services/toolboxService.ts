import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { ToolboxTopic, ToolboxTopicSection } from "@/types"

function parseStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return item.trim()
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>
          return String(obj.name || obj.companyName || obj.company_name || obj.id || obj.text || "").trim()
        }
        return String(item ?? "").trim()
      })
      .filter(Boolean)
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim()
    if (!trimmed) return []
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return parseStringArray(parsed)
    } catch {
      // Fallback to comma-separated parsing below
    }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean)
  }
  return []
}

function parseJsonObject(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null
  if (typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return null
    }
  }
  return null
}

function normalizeSections(row: Record<string, unknown>): {
  overviewEn?: string
  overviewEs?: string
  sections: ToolboxTopicSection[]
  discussionStrings: string[]
  wordCount?: number
} {
  const contentObj = parseJsonObject(row.content)
  const rawDiscussionPoints = Array.isArray(row.discussion_points) ? row.discussion_points : []

  const rawSectionsCandidate =
    (Array.isArray(row.sections) && row.sections) ||
    (Array.isArray(row.structured_sections) && row.structured_sections) ||
    (Array.isArray(contentObj?.sections) && contentObj.sections) ||
    (Array.isArray(row.content) && row.content) ||
    (rawDiscussionPoints.some((item) => item && typeof item === "object") ? rawDiscussionPoints : [])

  const sections: ToolboxTopicSection[] = (rawSectionsCandidate || [])
    .map((secItem: unknown, idx: number): ToolboxTopicSection | null => {
      if (typeof secItem === "string") {
        const cleanText = secItem.trim()
        return cleanText
          ? { heading: `Section ${idx + 1}`, bullets: [cleanText] }
          : null
      }
      if (!secItem || typeof secItem !== "object") return null
      const sec = secItem as Record<string, unknown>
      const heading = String(
        sec.heading || sec.title || sec.section_title || sec.heading_en || sec.title_en || `Section ${idx + 1}`
      ).trim()
      const headingEs = sec.headingEs || sec.heading_es || sec.titleEs || sec.title_es
      const summary = sec.summary || sec.body || sec.description || sec.intro || sec.text || sec.summary_en
      const summaryEs = sec.summaryEs || sec.summary_es || sec.body_es || sec.description_es
      const bullets = parseStringArray(
        sec.bullets || sec.points || sec.items || sec.bullet_points || sec.bullets_en || sec.list
      )
      const bulletsEs = parseStringArray(sec.bulletsEs || sec.bullets_es || sec.points_es || sec.items_es)

      if (!heading && !summary && bullets.length === 0) return null
      return {
        heading,
        headingEs: headingEs ? String(headingEs).trim() : undefined,
        summary: summary ? String(summary).trim() : undefined,
        summaryEs: summaryEs ? String(summaryEs).trim() : undefined,
        bullets,
        bulletsEs: bulletsEs.length > 0 ? bulletsEs : undefined,
      }
    })
    .filter((s: ToolboxTopicSection | null): s is ToolboxTopicSection => Boolean(s))

  const discussionStrings = rawDiscussionPoints
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())

  const overviewEnRaw =
    row.overview_en || row.overview || row.intro_en || contentObj?.overview || contentObj?.intro || row.summary
  const overviewEsRaw =
    row.overview_es || row.intro_es || contentObj?.overview_es || contentObj?.intro_es || row.summary_es

  const combinedText = [
    overviewEnRaw ? String(overviewEnRaw) : "",
    ...sections.map((s) => `${s.heading} ${s.summary || ""} ${s.bullets.join(" ")}`),
    ...discussionStrings,
  ]
    .join(" ")
    .trim()

  const calculatedWords = combinedText ? combinedText.split(/\s+/).filter(Boolean).length : 0

  return {
    overviewEn: overviewEnRaw ? String(overviewEnRaw).trim() : undefined,
    overviewEs: overviewEsRaw ? String(overviewEsRaw).trim() : undefined,
    sections,
    discussionStrings,
    wordCount: typeof row.word_count === "number" ? row.word_count : calculatedWords || undefined,
  }
}

export function matchesAssignedCompanies(
  assignedCompanies: string[] | undefined,
  companyName?: string,
  companyId?: string | null
): boolean {
  if (!assignedCompanies || assignedCompanies.length === 0) return true
  const normalizedList = assignedCompanies.map((c) => c.trim().toLowerCase()).filter(Boolean)
  if (normalizedList.length === 0) return true
  if (normalizedList.some((c) => c === "all" || c === "all companies" || c === "*")) return true

  const targetName = (companyName || "").trim().toLowerCase()
  const targetId = (companyId || "").trim().toLowerCase()
  if (!targetName && !targetId) return true

  return normalizedList.some((entry) => (targetName && entry === targetName) || (targetId && entry === targetId))
}

export const toolboxService = {
  /**
   * Fetch all toolbox safety topics from Supabase, optionally scoped to company
   */
  async fetchTopics(companyFilter?: { companyName?: string; companyId?: string | null }): Promise<ToolboxTopic[]> {
    if (!isSupabaseConfigured) {
      console.warn("[toolboxService] Supabase is not configured.")
      return []
    }

    try {
      const { data, error } = await supabase
        .from("toolbox_topics")
        .select("*")
        .order("number", { ascending: true })

      if (error) {
        console.error("[toolboxService] Error fetching topics:", error.message)
        return []
      }

      const mapped = (data || []).map((rawRow): ToolboxTopic => {
        const row = rawRow as Record<string, unknown>
        const assignedCompanies = parseStringArray(row.assigned_companies)
        const normalized = normalizeSections(row)
        const contentObj = parseJsonObject(row.content)
        const rawStatus = String(row.status || "").toLowerCase()

        return {
          id: String(row.id || ""),
          number: Number(row.number || 0),
          titleEn: String(row.title_en || row.title || "Safety Topic"),
          titleEs: String(row.title_es || row.title_en || row.title || "Tema de Seguridad"),
          trade: String(row.trade || row.category || "Concrete & Masonry"),
          oshaStandard: String(row.osha_standard || "OSHA Standard"),
          durationMinutes: Number(row.duration_minutes || 15),
          assignedCompanies,
          overviewEn: normalized.overviewEn,
          overviewEs: normalized.overviewEs,
          sections: normalized.sections,
          wordCount: normalized.wordCount,
          keyHazards: Array.isArray(row.key_hazards)
            ? (row.key_hazards as string[])
            : parseStringArray(contentObj?.key_hazards || contentObj?.keyHazards),
          discussionPoints:
            normalized.discussionStrings.length > 0
              ? normalized.discussionStrings
              : parseStringArray(contentObj?.discussion_points || contentObj?.discussionPoints),
          recommendedActionItems: Array.isArray(row.recommended_action_items)
            ? (row.recommended_action_items as string[])
            : parseStringArray(contentObj?.recommended_action_items || contentObj?.recommendedActionItems),
          lastCovered: row.last_covered ? String(row.last_covered) : undefined,
          status: (rawStatus === "inactive" || rawStatus === "no") ? "inactive" : "active",
        }
      })

      if (!companyFilter?.companyName && !companyFilter?.companyId) {
        return mapped
      }

      return mapped.filter((topic) =>
        matchesAssignedCompanies(topic.assignedCompanies, companyFilter.companyName, companyFilter.companyId)
      )
    } catch (err) {
      console.error("[toolboxService] Unexpected error:", err)
      return []
    }
  },

  /**
   * Update the last covered date for a topic
   */
  async markTopicCovered(topicId: string, dateIsoString: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false

    try {
      const { error } = await supabase
        .from("toolbox_topics")
        .update({ last_covered: dateIsoString })
        .eq("id", topicId)

      if (error) {
        console.error("[toolboxService] Error marking covered:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[toolboxService] Exception marking covered:", err)
      return false
    }
  },

  /**
   * Upload signed Toolbox Talk PDF or minutes record to 'toolbox-talks' bucket
   */
  async uploadTalkDocument(fileName: string, fileData: Blob | Uint8Array, contentType: string = "application/pdf"): Promise<string | null> {
    // If data is an HTML blob, convert directly to data URI so it works 100% reliably
    // without requiring manual storage bucket setup or failing with Supabase RLS 400 errors
    try {
      if (fileData instanceof Blob && (contentType.includes("html") || fileData.type.includes("html"))) {
        const text = await fileData.text()
        return `data:text/html;charset=utf-8,${encodeURIComponent(text)}`
      }
    } catch (e) {
      console.warn("[toolboxService] Data URI encoding warning:", e)
    }

    if (!isSupabaseConfigured) return null

    try {
      const path = `${Date.now()}_${fileName}`
      const { data, error } = await supabase.storage
        .from("toolbox-talks")
        .upload(path, fileData, {
          contentType,
          upsert: true,
        })

      if (error) {
        return null
      }

      const { data: publicUrlData } = supabase.storage
        .from("toolbox-talks")
        .getPublicUrl(data.path)

      return publicUrlData.publicUrl || null
    } catch {
      return null
    }
  },

  /**
   * Fetch company-wide weekly Toolbox Talk lock settings
   */
  async fetchWeeklyLockConfig(): Promise<{ oneTalkPerWeek: boolean }> {
    const fallback = { oneTalkPerWeek: false }

    if (!isSupabaseConfigured) return fallback

    try {
      const { data, error } = await supabase
        .from("jobsites")
        .select("emergency_hospital")
        .eq("id", "global-toolbox-schedule")
        .maybeSingle()

      if (error || !data?.emergency_hospital) {
        return fallback
      }

      const conf = data.emergency_hospital
      return {
        oneTalkPerWeek: conf.oneTalkPerWeek === true,
      }
    } catch (err) {
      console.error("[toolboxService] Error fetching weekly lock config:", err)
      return fallback
    }
  },

  /**
   * Check if the active jobsite already has a toolbox talk submitted this week
   */
  async checkSiteWeeklySubmission(jobSiteId: string): Promise<{
    isCompletedThisWeek: boolean
    latestSubmission?: Record<string, unknown>
  }> {
    if (!isSupabaseConfigured || !jobSiteId) {
      return { isCompletedThisWeek: false }
    }

    try {
      // Calculate current week Monday 00:00:00 to Sunday 23:59:59
      const now = new Date()
      const day = now.getDay()
      const diffToMonday = now.getDate() - day + (day === 0 ? -6 : 1) // adjust when day is sunday
      const monday = new Date(now.setDate(diffToMonday))
      monday.setHours(0, 0, 0, 0)

      const { data, error } = await supabase
        .from("submissions")
        .select("*")
        .eq("module_type", "toolbox_talk")
        .eq("job_site_id", jobSiteId)
        .gte("created_at", monday.toISOString())
        .order("created_at", { ascending: false })
        .limit(1)

      if (error) {
        console.error("[toolboxService] checkSiteWeeklySubmission error:", error.message)
        return { isCompletedThisWeek: false }
      }

      if (data && data.length > 0) {
        return {
          isCompletedThisWeek: true,
          latestSubmission: data[0],
        }
      }

      return { isCompletedThisWeek: false }
    } catch (err) {
      console.error("[toolboxService] checkSiteWeeklySubmission exception:", err)
      return { isCompletedThisWeek: false }
    }
  },
}
