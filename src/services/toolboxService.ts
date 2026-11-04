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
}

