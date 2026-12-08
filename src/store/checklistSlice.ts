import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit"
import type {
  ChecklistItem,
  JobsiteSetupItemState,
  JobsiteTradeAssignment,
} from "@/types"
import { checklistService } from "@/services/checklistService"
import { filterDailyChecklistItemsForToday } from "@/data/checklistV4Constants"
import { MOCK_DAILY_CHECKLIST_ITEMS } from "@/data/mockData"

export interface MobileChecklistState {
  activeJobsiteId: string
  activeAssignedTrades: string[]
  activeLegacyTrade: string
  items: ChecklistItem[]
  allSiteTemplates: ChecklistItem[]
  tradeAssignments: JobsiteTradeAssignment[]
  setupStates: JobsiteSetupItemState[]
  isV4Site: boolean
  loading: boolean
  v4Loading: boolean
  error: string | null
  activePage: number
  inspectingArea: string
  signatureData: string
  lastSyncedAt: string | null
  realtimeConnected: boolean
}

const initialState: MobileChecklistState = {
  activeJobsiteId: "",
  activeAssignedTrades: [],
  activeLegacyTrade: "",
  items: MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    status: "unanswered",
    notes: undefined,
    photoUri: undefined,
  })),
  allSiteTemplates: [],
  tradeAssignments: [],
  setupStates: [],
  isV4Site: false,
  loading: false,
  v4Loading: false,
  error: null,
  activePage: 1,
  inspectingArea: "",
  signatureData: "",
  lastSyncedAt: null,
  realtimeConnected: false,
}

function mergeResponsesIntoItems(
  nextItems: ChecklistItem[],
  prevItems: ChecklistItem[]
): ChecklistItem[] {
  const prevMap = new Map(
    prevItems.map((i) => [
      i.id,
      { status: i.status, notes: i.notes, photoUri: i.photoUri, audioUri: i.audioUri, audioDuration: i.audioDuration },
    ])
  )
  return nextItems.map((item) => {
    const prev = prevMap.get(item.id)
    if (!prev) return item
    return {
      ...item,
      status: prev.status,
      notes: prev.notes,
      photoUri: prev.photoUri,
      audioUri: prev.audioUri,
      audioDuration: prev.audioDuration,
    }
  })
}

// Async thunk to fetch site-specific checklist + V4 bundle
export const fetchSiteChecklist = createAsyncThunk(
  "checklist/fetchSiteChecklist",
  async (siteId: string, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { checklist: MobileChecklistState }
      const assignedTrades =
        state.checklist.activeJobsiteId === siteId
          ? state.checklist.activeAssignedTrades
          : undefined
      const legacyTrade =
        state.checklist.activeJobsiteId === siteId
          ? state.checklist.activeLegacyTrade
          : undefined
      const bundle = await checklistService.fetchV4BundleForJob(
        siteId,
        assignedTrades,
        legacyTrade
      )
      return { siteId, bundle }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to fetch site checklist"
      return rejectWithValue(msg)
    }
  }
)

export const fetchSiteV4State = createAsyncThunk(
  "checklist/fetchSiteV4State",
  async (
    params: { jobsiteId: string; assignedTrades?: string[] | null; legacyTrade?: string | null },
    { rejectWithValue }
  ) => {
    try {
      const bundle = await checklistService.fetchV4BundleForJob(
        params.jobsiteId,
        params.assignedTrades,
        params.legacyTrade
      )
      return {
        siteId: params.jobsiteId,
        assignedTrades: params.assignedTrades || [],
        legacyTrade: params.legacyTrade || "",
        bundle,
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to fetch V4 checklist state"
      return rejectWithValue(msg)
    }
  }
)

export const checklistSlice = createSlice({
  name: "checklist",
  initialState,
  reducers: {
    setActiveJobsiteId: (state, action: PayloadAction<string>) => {
      state.activeJobsiteId = action.payload
      state.activePage = 1
    },
    setItems: (state, action: PayloadAction<ChecklistItem[]>) => {
      state.items = action.payload
    },
    updateItemStatus: (
      state,
      action: PayloadAction<{ id: string; status: "pass" | "fail" | "na" }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id)
      if (item) {
        item.status = action.payload.status
      }
    },
    updateItemNotes: (
      state,
      action: PayloadAction<{ id: string; notes: string }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id)
      if (item) {
        item.notes = action.payload.notes
      }
    },
    attachItemPhoto: (
      state,
      action: PayloadAction<{ id: string; photoUri: string }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id)
      if (item) {
        item.photoUri = action.payload.photoUri
      }
    },
    attachItemAudio: (
      state,
      action: PayloadAction<{ id: string; audioUri: string; audioDuration?: number }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id)
      if (item) {
        item.audioUri = action.payload.audioUri
        item.audioDuration = action.payload.audioDuration
      }
    },
    passAllRemaining: (state) => {
      state.items.forEach((item) => {
        if (item.status === "unanswered") {
          item.status = "pass"
        }
      })
    },
    setActivePage: (state, action: PayloadAction<number>) => {
      state.activePage = action.payload
    },
    setInspectingArea: (state, action: PayloadAction<string>) => {
      state.inspectingArea = action.payload
    },
    setSignatureData: (state, action: PayloadAction<string>) => {
      state.signatureData = action.payload
    },
    setRealtimeConnected: (state, action: PayloadAction<boolean>) => {
      state.realtimeConnected = action.payload
    },
    setTradeAssignmentsState: (
      state,
      action: PayloadAction<JobsiteTradeAssignment[]>
    ) => {
      state.tradeAssignments = action.payload
      if (state.isV4Site && state.allSiteTemplates.length > 0) {
        const filtered = filterDailyChecklistItemsForToday(
          state.allSiteTemplates,
          state.tradeAssignments,
          state.setupStates
        )
        state.items = mergeResponsesIntoItems(filtered.items, state.items)
        state.activePage = 1
      }
    },
    upsertSetupStateLocal: (
      state,
      action: PayloadAction<JobsiteSetupItemState>
    ) => {
      const idx = state.setupStates.findIndex(
        (s) =>
          s.id === action.payload.id ||
          s.templateItemId === action.payload.templateItemId
      )
      if (idx >= 0) {
        state.setupStates[idx] = action.payload
      } else {
        state.setupStates.push(action.payload)
      }
    },
    setSetupStatesLocal: (
      state,
      action: PayloadAction<JobsiteSetupItemState[]>
    ) => {
      state.setupStates = action.payload
      if (state.isV4Site && state.allSiteTemplates.length > 0) {
        const filtered = filterDailyChecklistItemsForToday(
          state.allSiteTemplates,
          state.tradeAssignments,
          state.setupStates
        )
        state.items = mergeResponsesIntoItems(filtered.items, state.items)
      }
    },
    resetInspection: (state) => {
      state.items = state.items.map((it) => ({
        ...it,
        status: "unanswered",
        notes: undefined,
        photoUri: undefined,
      }))
      state.activePage = 1
      state.inspectingArea = ""
      state.signatureData = ""
    },
    // Real-time snapshot payload received from Supabase
    checklistSnapshotReceived: (
      state,
      action: PayloadAction<{ siteId: string; items: ChecklistItem[] }>
    ) => {
      const { siteId, items } = action.payload
      // Match active site or global fallback
      const isRelevant =
        siteId === state.activeJobsiteId ||
        siteId === "global-checklist-template"

      if (isRelevant && Array.isArray(items) && items.length > 0) {
        // Merge with existing user answers if user already answered some items
        const existingStatusMap = new Map(
          state.items.map((i) => [i.id, { status: i.status, notes: i.notes, photoUri: i.photoUri }])
        )

        state.items = items.map((newItem) => {
          const prev = existingStatusMap.get(newItem.id)
          return {
            ...newItem,
            status: prev ? prev.status : "unanswered",
            notes: prev ? prev.notes : undefined,
            photoUri: prev ? prev.photoUri : undefined,
          }
        })
        state.lastSyncedAt = new Date().toISOString()
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSiteChecklist.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchSiteChecklist.fulfilled, (state, action) => {
        state.loading = false
        state.activeJobsiteId = action.payload.siteId
        state.allSiteTemplates = action.payload.bundle.templates
        state.tradeAssignments = action.payload.bundle.tradeAssignments
        state.setupStates = action.payload.bundle.setupStates
        state.isV4Site = action.payload.bundle.isV4Site
        state.items = mergeResponsesIntoItems(
          action.payload.bundle.dailyItems,
          state.activeJobsiteId === action.payload.siteId ? state.items : []
        )
        state.activePage = 1
        state.lastSyncedAt = new Date().toISOString()
      })
      .addCase(fetchSiteChecklist.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      .addCase(fetchSiteV4State.pending, (state, action) => {
        state.v4Loading = true
        state.error = null
        if (state.activeJobsiteId !== action.meta.arg.jobsiteId) {
          state.activeJobsiteId = action.meta.arg.jobsiteId
        }
        state.activeAssignedTrades = action.meta.arg.assignedTrades || []
        state.activeLegacyTrade = action.meta.arg.legacyTrade || ""
      })
      .addCase(fetchSiteV4State.fulfilled, (state, action) => {
        const sameSite = state.activeJobsiteId === action.payload.siteId
        state.v4Loading = false
        state.activeJobsiteId = action.payload.siteId
        state.activeAssignedTrades = action.payload.assignedTrades
        state.activeLegacyTrade = action.payload.legacyTrade
        state.allSiteTemplates = action.payload.bundle.templates
        state.tradeAssignments = action.payload.bundle.tradeAssignments
        state.setupStates = action.payload.bundle.setupStates
        state.isV4Site = action.payload.bundle.isV4Site
        state.items = mergeResponsesIntoItems(
          action.payload.bundle.dailyItems,
          sameSite ? state.items : []
        )
        state.lastSyncedAt = new Date().toISOString()
      })
      .addCase(fetchSiteV4State.rejected, (state, action) => {
        state.v4Loading = false
        state.error = action.payload as string
      })
  },
})

export const {
  setActiveJobsiteId,
  setItems,
  updateItemStatus,
  updateItemNotes,
  attachItemPhoto,
  attachItemAudio,
  passAllRemaining,
  setActivePage,
  setInspectingArea,
  setSignatureData,
  setRealtimeConnected,
  setTradeAssignmentsState,
  upsertSetupStateLocal,
  setSetupStatesLocal,
  resetInspection,
  checklistSnapshotReceived,
} = checklistSlice.actions

export default checklistSlice.reducer
