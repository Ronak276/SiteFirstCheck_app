import { configureStore } from "@reduxjs/toolkit"
import { useDispatch, useSelector, type TypedUseSelectorHook } from "react-redux"
import checklistReducer, {
  setRealtimeConnected,
  checklistSnapshotReceived,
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
 * Whenever the dashboard publishes a new checklist or edits an item,
 * Supabase pushes the live snapshot directly to the mobile app without requiring refresh.
 */
export function setupMobileChecklistRealtime() {
  if (!isSupabaseConfigured) return () => {}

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
        const row = payload.new as any
        if (!row || !row.id) return

        const items: ChecklistItem[] = row.emergency_hospital?.customChecklist
        if (Array.isArray(items)) {
          store.dispatch(
            checklistSnapshotReceived({
              siteId: row.id,
              items,
            })
          )
        }
      }
    )
    .subscribe((status) => {
      store.dispatch(setRealtimeConnected(status === "SUBSCRIBED"))
    })

  return () => {
    supabase.removeChannel(channel)
  }
}
