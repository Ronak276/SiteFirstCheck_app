import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { ToolboxTopic } from "@/types"

export const toolboxService = {
  /**
   * Fetch all toolbox safety topics from Supabase
   */
  async fetchTopics(): Promise<ToolboxTopic[]> {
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

      return (data || []).map((row: any) => ({
        id: row.id,
        number: row.number,
        titleEn: row.title_en,
        titleEs: row.title_es,
        trade: row.trade || "Concrete & Masonry",
        oshaStandard: row.osha_standard,
        durationMinutes: row.duration_minutes || 15,
        keyHazards: Array.isArray(row.key_hazards) ? row.key_hazards : [],
        discussionPoints: Array.isArray(row.discussion_points) ? row.discussion_points : [],
        recommendedActionItems: Array.isArray(row.recommended_action_items) ? row.recommended_action_items : [],
        lastCovered: row.last_covered || undefined,
        status: (row.status?.toLowerCase() === "inactive" || row.status === "no") ? "inactive" : "active",
      }))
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
    } catch (err) {
      return null
    }
  },

  /**
   * Fetch company-wide weekly Toolbox Talk schedule & lock settings
   */
  async fetchScheduleConfig(): Promise<{
    scheduleDay: string
    enforceDayOfWeek: boolean
    oneTalkPerWeek: boolean
  }> {
    const fallback = {
      scheduleDay: "Friday",
      enforceDayOfWeek: true,
      oneTalkPerWeek: true,
    }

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
        scheduleDay: conf.scheduleDay || "Friday",
        enforceDayOfWeek: conf.enforceDayOfWeek !== false,
        oneTalkPerWeek: conf.oneTalkPerWeek !== false,
      }
    } catch (err) {
      console.error("[toolboxService] Error fetching schedule config:", err)
      return fallback
    }
  },

  /**
   * Check if the active jobsite already has a toolbox talk submitted this week
   */
  async checkSiteWeeklySubmission(jobSiteId: string): Promise<{
    isCompletedThisWeek: boolean
    latestSubmission?: any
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
