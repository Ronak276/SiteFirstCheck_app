import { configureStore } from "@reduxjs/toolkit"
import { useDispatch, useSelector, type TypedUseSelectorHook } from "react-redux"
import checklistReducer, {
  setRealtimeConnected,
  checklistSnapshotReceived,
  fetchSiteV4State,
} from "./checklistSlice"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { ChecklistItem } from "@/types"

export const store = configureStore({
  reducer: {
    checklist: checklistReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

/**
 * Real-time Supabase snapshot subscription for the mobile app.
 * Subscribes to jobsites, checklist_templates, jobsite_trades, and jobsite_setup_item_states
 * so any Admin Dashboard update reflects live in the Foreman app.
 */
export function setupMobileChecklistRealtime() {
  if (!isSupabaseConfigured) return () => {}

  let v4Debounce: ReturnType<typeof setTimeout> | null = null

  const scheduleV4Refresh = (targetSiteId?: string) => {
    const state = store.getState().checklist
    const activeId = state.activeJobsiteId
    if (!activeId) return
    if (targetSiteId && targetSiteId !== activeId) return

    if (v4Debounce) clearTimeout(v4Debounce)
    v4Debounce = setTimeout(() => {
      const curr = store.getState().checklist
      if (!curr.activeJobsiteId) return
      void store.dispatch(
        fetchSiteV4State({
          jobsiteId: curr.activeJobsiteId,
          assignedTrades: curr.activeAssignedTrades,
          legacyTrade: curr.activeLegacyTrade,
        })
      )
    }, 350)
  }

  const channel = supabase
    .channel("mobile_checklists_realtime")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "jobsites",
      },
      (payload) => {
        const row = payload.new as Record<string, unknown> | null
        if (!row || !row.id) return

        const eh = (row.emergency_hospital as { customChecklist?: ChecklistItem[] } | null) || null
        const items = eh?.customChecklist
        if (Array.isArray(items) && !store.getState().checklist.isV4Site) {
          store.dispatch(
            checklistSnapshotReceived({
              siteId: String(row.id),
              items,
            })
          )
        }
        if (String(row.id) === store.getState().checklist.activeJobsiteId) {
          scheduleV4Refresh(String(row.id))
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "checklist_templates",
      },
      (payload) => {
        const row = (payload.new || payload.old) as Record<string, unknown> | null
        const siteId = row?.jobsite_id ? String(row.jobsite_id) : undefined
        scheduleV4Refresh(siteId)
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "jobsite_trades",
      },
      (payload) => {
        const row = (payload.new || payload.old) as Record<string, unknown> | null
        const siteId = row?.jobsite_id ? String(row.jobsite_id) : undefined
        scheduleV4Refresh(siteId)
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "jobsite_setup_item_states",
      },
      (payload) => {
        const row = (payload.new || payload.old) as Record<string, unknown> | null
        const siteId = row?.jobsite_id ? String(row.jobsite_id) : undefined
        scheduleV4Refresh(siteId)
      }
    )
    .subscribe((status) => {
      store.dispatch(setRealtimeConnected(status === "SUBSCRIBED"))
    })

  return () => {
    if (v4Debounce) clearTimeout(v4Debounce)
    supabase.removeChannel(channel)
  }
}
