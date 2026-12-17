import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { UserRole } from "@/types"

export interface FAQItem {
  id: string
  question: string
  answer: string
  category: string
  targetAudience: string
  orderIndex: number
  status: string
  updatedAt: string
}

interface DBFaqRecord {
  id: string
  question: string
  answer: string
  category: string
  target_audience: string
  order_index: number
  status: string
  updated_at?: string
}

function mapDBFaqToItem(row: DBFaqRecord): FAQItem {
  return {
    id: row.id,
    question: row.question || "",
    answer: row.answer || "",
    category: row.category || "general",
    targetAudience: row.target_audience || "all",
    orderIndex: Number(row.order_index ?? 0),
    status: row.status || "published",
    updatedAt: row.updated_at ? row.updated_at.split("T")[0] : new Date().toISOString().split("T")[0],
  }
}

export const faqService = {
  /**
   * Fetch FAQs directly from Supabase public.faqs table based on user role.
   * If foreman: fetches target_audience in ('all', 'foreman')
   * If boss: fetches target_audience in ('all', 'boss')
   * If super_admin: fetches all published FAQs
   */
  async getFaqsForRole(role?: UserRole): Promise<{ data: FAQItem[]; error: Error | null }> {
    if (!isSupabaseConfigured) {
      return { data: [], error: new Error("Supabase is not configured.") }
    }

    try {
      let query = supabase
        .from("faqs")
        .select("*")
        .eq("status", "published")
        .order("order_index", { ascending: true })

      if (role === "superintendent") {
        query = query.eq("target_audience", "all")
      } else if (role === "foreman") {
        query = query.in("target_audience", ["all", "foreman"])
      } else if (role === "boss") {
        query = query.in("target_audience", ["all", "boss"])
      }

      const { data, error } = await query

      if (error) {
        console.error("[faqService.getFaqsForRole]", error)
        return { data: [], error: new Error(error.message) }
      }

      return {
        data: (data || []).map((row) => mapDBFaqToItem(row as DBFaqRecord)),
        error: null,
      }
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err))
      console.error("[faqService.getFaqsForRole exception]", error)
      return { data: [], error }
    }
  },
}
