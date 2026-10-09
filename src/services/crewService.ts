import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { Worker } from "@/types"
import { MOCK_CREW } from "@/data/mockData"

export const crewService = {
  async fetchAll(): Promise<Worker[]> {
    if (!isSupabaseConfigured) return MOCK_CREW
    try {
      const { data, error } = await supabase
        .from("workers")
        .select("*")
        .order("name", { ascending: true })

      if (error || !data || data.length === 0) {
        return MOCK_CREW
      }

      return data.map((row: any) => ({
        id: row.id,
        name: row.name,
        role: row.role || "Worker",
        phone: row.phone || "",
        trade: row.trade || "General",
        active: Boolean(row.active),
        certifications: row.certifications || [],
      }))
    } catch (err) {
      console.error("[crewService] Error fetching crew:", err)
      return MOCK_CREW
    }
  },

  async insertWorker(worker: Worker): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const { error } = await supabase.from("workers").upsert({
        id: worker.id,
        name: worker.name,
        role: worker.role,
        trade: worker.trade,
        phone: worker.phone,
        active: worker.active,
        certifications: worker.certifications,
      })
      if (error) {
        console.error("[crewService] Insert worker error:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[crewService] Error adding worker:", err)
      return false
    }
  },
}
