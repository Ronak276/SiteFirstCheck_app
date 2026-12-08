import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { normalizeTradeToV4, parseAssignedTrades } from "@/data/checklistV4Constants"
import type {
  ChecklistItem,
  JobsiteSetupItemState,
  JobsiteTradeAssignment,
  SetupAuditHistoryEntry,
  SetupItemStatus,
  SetupReopenReason,
} from "@/types"

function normalizeTradesArray(rawTrades?: string[] | null, fallback?: string | null): string[] {
  return parseAssignedTrades(rawTrades, fallback)
}

function mapTemplateRow(r: Record<string, unknown>): ChecklistItem {
  return {
    id: String(r.id || ""),
    tradeSpecific: normalizeTradeToV4(String(r.trade || "General Contractor")),
    checklistPhase:
      r.checklist_phase === "one_time_setup" ? "one_time_setup" : "daily_check",
    sectionTitle: String(r.section_title || ""),
    triggerType: (r.trigger_type as ChecklistItem["triggerType"]) || "daily_active",
    triggerKey: String(r.trigger_key || ""),
    renewalIntervalDays:
      typeof r.renewal_interval_days === "number"
        ? r.renewal_interval_days
        : null,
    renewalRuleNote: String(r.renewal_rule_note || ""),
    revisitOnChange: r.revisit_on_change !== false,
    category: (r.category as ChecklistItem["category"]) || "housekeeping",
    labelEn: String(r.label_en || ""),
    labelEs: String(r.label_es || r.label_en || ""),
    oshaRef: String(r.osha_ref || "1926 Standard"),
    jobsiteId: r.jobsite_id ? String(r.jobsite_id) : null,
    sortOrder: Number(r.sort_order ?? 0),
    isActive: r.is_active !== false,
    status: "unanswered",
  }
}

function mapTradeAssignmentRow(r: Record<string, unknown>): JobsiteTradeAssignment {
  return {
    id: String(r.id || ""),
    jobsiteId: String(r.jobsite_id || ""),
    trade: normalizeTradeToV4(String(r.trade || "")),
    workStatus:
      (r.work_status as JobsiteTradeAssignment["workStatus"]) || "pending_setup",
    isActiveToday: Boolean(r.is_active_today),
    activeOperations: Array.isArray(r.active_operations)
      ? (r.active_operations as string[])
      : [],
    startedAt: r.started_at ? String(r.started_at) : null,
    updatedAt: r.updated_at ? String(r.updated_at) : null,
  }
}

function mapSetupStateRow(r: Record<string, unknown>): JobsiteSetupItemState {
  const rawStatus = (r.status as SetupItemStatus) || "pending"
  const nextDue = r.next_due_at ? String(r.next_due_at) : null
  const isRenewalDue =
    rawStatus === "completed" &&
    Boolean(nextDue) &&
    !Number.isNaN(new Date(String(nextDue)).getTime()) &&
    new Date(String(nextDue)).getTime() <= Date.now()

  return {
    id: String(r.id || ""),
    jobsiteId: String(r.jobsite_id || ""),
    trade: normalizeTradeToV4(String(r.trade || "")),
    templateItemId: String(r.template_item_id || ""),
    status: isRenewalDue ? "renewal_due" : rawStatus,
    completedAt: r.completed_at ? String(r.completed_at) : null,
    completedBy: r.completed_by ? String(r.completed_by) : null,
    nextDueAt: nextDue,
    reopenReason: (r.reopen_reason as SetupReopenReason) || null,
    reopenNotes: r.reopen_notes ? String(r.reopen_notes) : null,
    reopenedAt: r.reopened_at ? String(r.reopened_at) : null,
    reopenedBy: r.reopened_by ? String(r.reopened_by) : null,
    history: Array.isArray(r.history)
      ? (r.history as SetupAuditHistoryEntry[])
      : [],
  }
}

export const checklistV4Service = {
  /**
   * Fetch active V4 checklist_templates for the jobsite's assigned trades (plus site overrides).
   */
  async fetchTemplatesForJobsite(
    jobsiteId: string,
    assignedTrades?: string[] | null,
    legacyTrade?: string | null
  ): Promise<ChecklistItem[]> {
    if (!isSupabaseConfigured || !jobsiteId) return []
    try {
      const { data, error } = await supabase
        .from("checklist_templates")
        .select("*")
        .eq("is_active", true)
        .or(`jobsite_id.is.null,jobsite_id.eq.${jobsiteId}`)
        .order("sort_order", { ascending: true })

      if (error || !data || data.length === 0) {
        if (error) {
          console.warn("[checklistV4Service] fetchTemplatesForJobsite:", error.message)
        }
        return []
      }

      const mapped = data.map((row) => mapTemplateRow(row as Record<string, unknown>))
      const trades = new Set(parseAssignedTrades(assignedTrades, legacyTrade))

      // If site has assigned trades configured, filter to those trades (preferring site overrides if id overlaps)
      const byId = new Map<string, ChecklistItem>()
      mapped.forEach((item) => {
        const itemTrade = normalizeTradeToV4(item.tradeSpecific || "General Contractor")
        if (trades.size > 0 && !trades.has(itemTrade)) return
        const prev = byId.get(item.id)
        if (!prev || item.jobsiteId === jobsiteId) {
          byId.set(item.id, item)
        }
      })

      return Array.from(byId.values()).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      )
    } catch (err) {
      console.warn("[checklistV4Service] fetchTemplatesForJobsite error:", err)
      return []
    }
  },

  /**
   * Fetch jobsite_trades for a jobsite, auto-provisioning missing trade rows & setup states if needed.
   */
  async fetchJobsiteTrades(
    jobsiteId: string,
    assignedTrades?: string[] | null,
    legacyTrade?: string | null,
    templates?: ChecklistItem[]
  ): Promise<JobsiteTradeAssignment[]> {
    if (!isSupabaseConfigured || !jobsiteId) return []
    try {
      const { data, error } = await supabase
        .from("jobsite_trades")
        .select("*")
        .eq("jobsite_id", jobsiteId)
        .order("trade", { ascending: true })

      if (error) {
        console.warn("[checklistV4Service] fetchJobsiteTrades:", error.message)
        return []
      }

      let rows = (data || []).map((row) =>
        mapTradeAssignmentRow(row as Record<string, unknown>)
      )

      const resolvedTrades = parseAssignedTrades(assignedTrades, legacyTrade)
      const existingTradeSet = new Set(rows.map((r) => r.trade))
      const missingTrades = resolvedTrades.filter((t) => !existingTradeSet.has(t))

      if (missingTrades.length > 0) {
        const newTradeRows = missingTrades.map((trade) => ({
          id: `jt-${jobsiteId}-${trade.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          jobsite_id: jobsiteId,
          trade,
          work_status: "pending_setup",
          is_active_today: true,
          active_operations: [],
          updated_at: new Date().toISOString(),
        }))
        const { error: upsertErr } = await supabase
          .from("jobsite_trades")
          .upsert(newTradeRows, { onConflict: "jobsite_id,trade" })

        if (!upsertErr) {
          rows = [
            ...rows,
            ...newTradeRows.map((r) => mapTradeAssignmentRow(r as Record<string, unknown>)),
          ]
        }
      }

      // Ensure pending setup rows exist if V4 templates are available
      if (templates && templates.length > 0) {
        const setupTemplates = templates.filter(
          (item) => item.checklistPhase === "one_time_setup"
        )
        if (setupTemplates.length > 0) {
          const existingStates = await this.fetchSetupStates(jobsiteId)
          const existingIds = new Set(existingStates.map((s) => s.templateItemId))
          const missingStates = setupTemplates
            .filter((item) => !existingIds.has(item.id))
            .map((item) => ({
              id: `jss-${jobsiteId}-${item.id}`,
              jobsite_id: jobsiteId,
              trade: normalizeTradeToV4(item.tradeSpecific || "General Contractor"),
              template_item_id: item.id,
              status: "pending",
              history: [],
              updated_at: new Date().toISOString(),
            }))

          if (missingStates.length > 0) {
            for (let i = 0; i < missingStates.length; i += 100) {
              await supabase
                .from("jobsite_setup_item_states")
                .upsert(missingStates.slice(i, i + 100), {
                  onConflict: "jobsite_id,template_item_id",
                })
            }
          }
        }
      }

      return rows
    } catch (err) {
      console.warn("[checklistV4Service] fetchJobsiteTrades error:", err)
      return []
    }
  },

  async updateTradeActivity(
    jobsiteId: string,
    trade: string,
    updates: Partial<
      Pick<JobsiteTradeAssignment, "isActiveToday" | "workStatus" | "activeOperations">
    >
  ): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured || !jobsiteId) {
      return { ok: false, error: "Supabase not configured" }
    }
    const normalizedTrade = normalizeTradeToV4(trade)
    try {
      const nowIso = new Date().toISOString()
      const rowPayload: Record<string, unknown> = {
        id: `jt-${jobsiteId}-${normalizedTrade.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        jobsite_id: jobsiteId,
        trade: normalizedTrade,
        updated_at: nowIso,
      }
      if (updates.isActiveToday !== undefined) {
        rowPayload.is_active_today = updates.isActiveToday
      }
      if (updates.workStatus !== undefined) {
        rowPayload.work_status = updates.workStatus
        if (updates.workStatus === "active") {
          rowPayload.started_at = nowIso
        }
      }
      if (updates.activeOperations !== undefined) {
        rowPayload.active_operations = updates.activeOperations
      }

      const { error } = await supabase
        .from("jobsite_trades")
        .upsert(rowPayload, { onConflict: "jobsite_id,trade" })

      if (error) return { ok: false, error: error.message }
      return { ok: true }
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to update trade activity",
      }
    }
  },

  async fetchSetupStates(jobsiteId: string): Promise<JobsiteSetupItemState[]> {
    if (!isSupabaseConfigured || !jobsiteId) return []
    try {
      const { data, error } = await supabase
        .from("jobsite_setup_item_states")
        .select("*")
        .eq("jobsite_id", jobsiteId)
        .order("updated_at", { ascending: false })

      if (error) {
        console.warn("[checklistV4Service] fetchSetupStates:", error.message)
        return []
      }
      return (data || []).map((row) => mapSetupStateRow(row as Record<string, unknown>))
    } catch {
      return []
    }
  },

  async completeSetupItem(params: {
    jobsiteId: string
    templateItem: ChecklistItem
    existingState?: JobsiteSetupItemState | null
    completedBy: string
    notes?: string
  }): Promise<{ ok: boolean; updatedState?: JobsiteSetupItemState; error?: string }> {
    if (!isSupabaseConfigured) return { ok: false, error: "Supabase not configured" }
    const { jobsiteId, templateItem, existingState, completedBy, notes } = params
    const trade = normalizeTradeToV4(templateItem.tradeSpecific || "General Contractor")
    const stateId = existingState?.id || `jss-${jobsiteId}-${templateItem.id}`
    const nowIso = new Date().toISOString()
    const nextDueAt =
      templateItem.renewalIntervalDays && templateItem.renewalIntervalDays > 0
        ? new Date(Date.now() + templateItem.renewalIntervalDays * 86_400_000).toISOString()
        : null

    const entry: SetupAuditHistoryEntry = {
      action: "completed",
      status: "completed",
      actor: completedBy,
      reason: null,
      notes: notes?.trim() || "",
      timestamp: nowIso,
    }

    const updatedHistory = [...(existingState?.history || []), entry]

    try {
      const { error } = await supabase.from("jobsite_setup_item_states").upsert(
        {
          id: stateId,
          jobsite_id: jobsiteId,
          trade,
          template_item_id: templateItem.id,
          status: "completed",
          completed_at: nowIso,
          completed_by: completedBy,
          next_due_at: nextDueAt,
          reopen_reason: null,
          reopen_notes: null,
          history: updatedHistory,
          updated_at: nowIso,
        },
        { onConflict: "jobsite_id,template_item_id" }
      )

      if (error) return { ok: false, error: error.message }

      const updatedState: JobsiteSetupItemState = {
        id: stateId,
        jobsiteId,
        trade,
        templateItemId: templateItem.id,
        status: "completed",
        completedAt: nowIso,
        completedBy,
        nextDueAt,
        reopenReason: null,
        reopenNotes: null,
        reopenedAt: existingState?.reopenedAt || null,
        reopenedBy: existingState?.reopenedBy || null,
        history: updatedHistory,
      }

      return { ok: true, updatedState }
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to complete setup item",
      }
    }
  },

  async reopenSetupItems(params: {
    jobsiteId: string
    items: Array<{ templateItem: ChecklistItem; existingState?: JobsiteSetupItemState | null }>
    reason: SetupReopenReason
    notes: string
    reopenedBy: string
  }): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured) return { ok: false, error: "Supabase not configured" }
    const { jobsiteId, items, reason, notes, reopenedBy } = params
    if (items.length === 0) return { ok: true }

    const nowIso = new Date().toISOString()
    try {
      const rows = items.map(({ templateItem, existingState }) => {
        const trade = normalizeTradeToV4(templateItem.tradeSpecific || "General Contractor")
        const entry: SetupAuditHistoryEntry = {
          action: "reopened",
          status: "reopened",
          actor: reopenedBy,
          reason,
          notes: notes.trim(),
          timestamp: nowIso,
        }
        return {
          id: existingState?.id || `jss-${jobsiteId}-${templateItem.id}`,
          jobsite_id: jobsiteId,
          trade,
          template_item_id: templateItem.id,
          status: "reopened",
          reopen_reason: reason,
          reopen_notes: notes.trim(),
          reopened_at: nowIso,
          reopened_by: reopenedBy,
          history: [...(existingState?.history || []), entry],
          updated_at: nowIso,
        }
      })

      const { error } = await supabase
        .from("jobsite_setup_item_states")
        .upsert(rows, { onConflict: "jobsite_id,template_item_id" })

      if (error) return { ok: false, error: error.message }

      // Keep affected trades in pending_setup status while reopened items exist
      const affectedTrades = Array.from(new Set(rows.map((r) => r.trade)))
      await Promise.all(
        affectedTrades.map((trade) =>
          this.updateTradeActivity(jobsiteId, trade, { workStatus: "pending_setup" })
        )
      )

      return { ok: true }
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to reopen setup items",
      }
    }
  },

  /**
   * Activates or clears an operation/event flag (e.g., 'incident_or_defect') on all assigned trades for a jobsite.
   */
  async triggerOperationFlag(
    jobsiteId: string,
    operationKey: string,
    active: boolean,
    assignedTrades?: string[] | null,
    legacyTrade?: string | null
  ): Promise<boolean> {
    if (!isSupabaseConfigured || !jobsiteId || !operationKey) return false
    try {
      const trades = await this.fetchJobsiteTrades(jobsiteId, assignedTrades, legacyTrade)
      if (trades.length === 0) return false

      const results = await Promise.all(
        trades.map((row) => {
          const prevOps = Array.isArray(row.activeOperations) ? row.activeOperations : []
          const nextOps = active
            ? Array.from(new Set([...prevOps, operationKey]))
            : prevOps.filter((op) => op !== operationKey)

          return this.updateTradeActivity(jobsiteId, row.trade, {
            activeOperations: nextOps,
          })
        })
      )
      return results.every((r) => r.ok)
    } catch (err) {
      console.warn("[checklistV4Service] triggerOperationFlag error:", err)
      return false
    }
  },

  /**
   * Synchronizes multi-trade assignments for a jobsite and auto-provisions
   * jobsite_trades + pending One-Time Setup items in jobsite_setup_item_states.
   */
  async syncJobsiteTrades(
    jobsiteId: string,
    rawTrades: string[]
  ): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured || !jobsiteId || jobsiteId === "global") {
      return { ok: true }
    }

    const normalizedTrades = normalizeTradesArray(rawTrades)
    try {
      const existing = await this.fetchJobsiteTrades(jobsiteId)
      const existingByTrade = new Map(existing.map((e) => [e.trade, e]))

      const toDeleteIds = existing
        .filter((e) => !normalizedTrades.includes(e.trade))
        .map((e) => e.id)

      if (toDeleteIds.length > 0) {
        await supabase.from("jobsite_trades").delete().in("id", toDeleteIds)
      }

      if (normalizedTrades.length > 0) {
        const upsertRows = normalizedTrades.map((trade) => {
          const prev = existingByTrade.get(trade)
          return {
            id: prev?.id || `jt-${jobsiteId}-${trade.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            jobsite_id: jobsiteId,
            trade,
            work_status: prev?.workStatus || "pending_setup",
            is_active_today: prev?.isActiveToday ?? true,
            active_operations: prev?.activeOperations || [],
            started_at: prev?.startedAt || null,
            updated_at: new Date().toISOString(),
          }
        })

        const { error: tradeErr } = await supabase
          .from("jobsite_trades")
          .upsert(upsertRows, { onConflict: "jobsite_id,trade" })

        if (tradeErr) {
          console.warn("[checklistV4Service] syncJobsiteTrades warning:", tradeErr.message)
        }
      }

      // Fetch templates across assigned trades and auto-provision pending One-Time Setup states
      const templates = await this.fetchTemplatesForJobsite(jobsiteId, normalizedTrades)
      const setupItems = templates.filter(
        (item) => item.checklistPhase === "one_time_setup"
      )

      if (setupItems.length > 0) {
        const existingStates = await this.fetchSetupStates(jobsiteId)
        const existingItemIds = new Set(existingStates.map((s) => s.templateItemId))
        const missingSetupRows = setupItems
          .filter((item) => !existingItemIds.has(item.id))
          .map((item) => ({
            id: `jss-${jobsiteId}-${item.id}`,
            jobsite_id: jobsiteId,
            trade: normalizeTradeToV4(item.tradeSpecific || "General Contractor"),
            template_item_id: item.id,
            status: "pending",
            history: [],
            updated_at: new Date().toISOString(),
          }))

        if (missingSetupRows.length > 0) {
          for (let i = 0; i < missingSetupRows.length; i += 100) {
            await supabase
              .from("jobsite_setup_item_states")
              .upsert(missingSetupRows.slice(i, i + 100), {
                onConflict: "jobsite_id,template_item_id",
              })
          }
        }
      }

      // Sync backward-compatible customChecklist + assigned_trades on jobsites row
      if (templates.length > 0) {
        const { data: siteRow } = await supabase
          .from("jobsites")
          .select("emergency_hospital")
          .eq("id", jobsiteId)
          .maybeSingle()

        const currentHospital =
          (siteRow?.emergency_hospital as Record<string, unknown> | null) || {}

        await supabase
          .from("jobsites")
          .update({
            assigned_trades: normalizedTrades,
            trade: normalizedTrades.join(", "),
            emergency_hospital: {
              ...currentHospital,
              customChecklist: templates,
            },
            updated_at: new Date().toISOString(),
          })
          .eq("id", jobsiteId)
      }

      return { ok: true }
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to sync jobsite trades",
      }
    }
  },
}
