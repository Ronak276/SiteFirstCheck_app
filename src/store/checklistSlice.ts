import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit"
import type { ChecklistItem } from "@/types"
import { checklistService } from "@/services/checklistService"
import { MOCK_DAILY_CHECKLIST_ITEMS } from "@/data/mockData"

export interface MobileChecklistState {
  activeJobsiteId: string
  items: ChecklistItem[]
  loading: boolean
  error: string | null
  activePage: number
  inspectingArea: string
  signatureData: string
  lastSyncedAt: string | null
  realtimeConnected: boolean
}

const initialState: MobileChecklistState = {
  activeJobsiteId: "",
  items: MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
    ...item,
    status: "unanswered",
    notes: undefined,
    photoUri: undefined,
  })),
  loading: false,
  error: null,
  activePage: 1,
  inspectingArea: "",
  signatureData: "",
  lastSyncedAt: null,
  realtimeConnected: false,
}

// Async thunk to fetch site-specific checklist
export const fetchSiteChecklist = createAsyncThunk(
  "checklist/fetchSiteChecklist",
  async (siteId: string, { rejectWithValue }) => {
    try {
      const items = await checklistService.fetchChecklistForJob(siteId)
      return { siteId, items }
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to fetch site checklist")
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
        state.items = action.payload.items
        state.activePage = 1
        state.lastSyncedAt = new Date().toISOString()
      })
      .addCase(fetchSiteChecklist.rejected, (state, action) => {
        state.loading = false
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
  resetInspection,
  checklistSnapshotReceived,
} = checklistSlice.actions

export default checklistSlice.reducer
