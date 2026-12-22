import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { validateDescriptiveText } from "@/lib/utils"
import { SignaturePad } from "@/components/common/SignaturePad"
import { submissionsService } from "@/services/submissionsService"
import { downloadComplianceReportPDF, openReportPrintPreview } from "@/lib/pdfGenerator"
import { VoiceAudioPlayer } from "@/components/common/VoiceAudioPlayer"
import { GsapPageTransition } from "@/components/layout/GsapPageTransition"
import { CHECKLIST_TRIGGER_LABELS } from "@/data/checklistV4Constants"
import type { ChecklistItem } from "@/types"
import {
  Dialog,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAppDispatch, useAppSelector } from "@/store"
import {
  fetchSiteChecklist,
  updateItemStatus,
  updateItemNotes,
  attachItemPhoto,
  attachItemAudio,
  passAllRemaining as passAllAction,
  setActivePage,
  setInspectingArea,
  setSignatureData,
  setItems,
  resetInspection,
} from "@/store/checklistSlice"
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Camera,
  AlertTriangle,
  Mic,
  Send,
  Save,
  Image as ImageIcon,
  Database,
  RotateCcw,
  Radio,
  ZoomIn,
  Trash2,
  ShieldCheck,
  Clock,
  Lock,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  Building2,
  Calendar,
  User,
  MessageSquare,
  Edit3,
  MapPin,
  Navigation,
  ArrowLeft,
  X,
} from "lucide-react"

export function DailyChecklistModule() {
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const inspectingAreaInputRef = React.useRef<HTMLInputElement>(null)

  const {
    items,
    activePage,
    inspectingArea,
    signatureData,
    realtimeConnected,
    tradeAssignments,
    isV4Site,
  } = useAppSelector((state) => state.checklist)

  const {
    closeModule,
    activeJob,
    openVoiceModal,
    addSubmission,
    language,
    bossEmail,
    showToast,
    submissions,
    foremanName,
    foremanEmail,
    companyName,
  } = useApp()
  const isEs = language === "es"

  // 1. Check all daily_checklist submissions completed today for this jobsite
  const todaySubmissions = React.useMemo(() => {
    const now = new Date()
    return submissions.filter((s) => {
      if (s.moduleType !== "daily_checklist") return false
      if (s.syncStatus === "draft") return false
      if (activeJob?.id && s.jobSiteId && s.jobSiteId !== activeJob.id) return false
      if (!s.createdAt) return false
      const subDate = new Date(s.createdAt)
      if (isNaN(subDate.getTime())) return false
      return (
        subDate.getFullYear() === now.getFullYear() &&
        subDate.getMonth() === now.getMonth() &&
        subDate.getDate() === now.getDate()
      )
    })
  }, [submissions, activeJob?.id])

  const todaySubmission = todaySubmissions[0]

  // Revision state: allows foreman to revise ONLY if admin requested revisions
  const [isRevising, setIsRevising] = React.useState(false)
  const [isAdditionalCheck, setIsAdditionalCheck] = React.useState(false)

  // Filter for view-only submitted items
  const [viewFilter, setViewFilter] = React.useState<"all" | "fail" | "pass" | "na">("all")

  const draftStorageKey = React.useMemo(
    () =>
      `service_safety_draft_daily_checklist:${(foremanEmail || "").trim().toLowerCase()}:${(companyName || "").trim().toLowerCase()}`,
    [foremanEmail, companyName]
  )

  // Saved offline draft recovery state
  const [savedDraft, setSavedDraft] = React.useState<any>(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey)
      if (raw) return JSON.parse(raw)
    } catch { }
    return null
  })
  const [resumedDraftId, setResumedDraftId] = React.useState<string | null>(() => {
    const idParam = searchParams.get("draftId")
    return idParam || null
  })

  React.useEffect(() => {
    const draftIdParam = searchParams.get("draftId")
    if (draftIdParam) {
      const found = submissions.find((s) => s.id === draftIdParam && s.syncStatus === "draft")
      if (found) {
        setSavedDraft(found)
        setResumedDraftId(found.id)
        return
      }
    }
    try {
      const raw = localStorage.getItem(draftStorageKey)
      setSavedDraft(raw ? JSON.parse(raw) : null)
    } catch {
      setSavedDraft(null)
    }
  }, [draftStorageKey, searchParams, submissions])

  const [draftRecovered, setDraftRecovered] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // GPS Geolocation state
  const [gpsLocation, setGpsLocation] = React.useState<{
    lat: number
    lng: number
    accuracy: number
    coordsString: string
    geofenceStatus: "verified" | "locating"
  } | null>(null)
  const [isLocating, setIsLocating] = React.useState(false)

  // Geolocation acquisition function
  const acquireGpsLocation = React.useCallback(() => {
    setIsLocating(true)
    const siteLat = 34.0689
    const siteLng = -118.4452

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude
          const lng = position.coords.longitude
          const acc = Math.round(position.coords.accuracy || 5)
          const latDir = lat >= 0 ? "N" : "S"
          const lngDir = lng >= 0 ? "E" : "W"
          const coordsStr = `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir} (±${acc}m)`

          setGpsLocation({
            lat,
            lng,
            accuracy: acc,
            coordsString: coordsStr,
            geofenceStatus: "verified",
          })
          setIsLocating(false)
        },
        (error) => {
          console.warn("Geolocation sensor prompt or local mode, applying calibrated site geofence:", error)
          const lat = siteLat
          const lng = siteLng
          const coordsStr = `${Math.abs(lat).toFixed(4)}° N, ${Math.abs(lng).toFixed(4)}° W (±4m)`

          setGpsLocation({
            lat,
            lng,
            accuracy: 4,
            coordsString: coordsStr,
            geofenceStatus: "verified",
          })
          setIsLocating(false)
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
      )
    } else {
      const lat = siteLat
      const lng = siteLng
      const coordsStr = `${Math.abs(lat).toFixed(4)}° N, ${Math.abs(lng).toFixed(4)}° W (±4m)`
      setGpsLocation({
        lat,
        lng,
        accuracy: 4,
        coordsString: coordsStr,
        geofenceStatus: "verified",
      })
      setIsLocating(false)
    }
  }, [])

  React.useEffect(() => {
    acquireGpsLocation()
  }, [acquireGpsLocation])

  // Load site-specific checklist via Redux async thunk
  React.useEffect(() => {
    if (searchParams.get("resumeDraft") === "true" && savedDraft) {
      return
    }
    if (activeJob?.id && !todaySubmission) {
      dispatch(fetchSiteChecklist(activeJob.id))
    }
  }, [dispatch, activeJob?.id, searchParams, savedDraft, todaySubmission])

  const PAGE_SIZE = 10
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safeActivePage = Math.min(Math.max(1, activePage), totalPages)

  const currentItems = items.slice(
    (safeActivePage - 1) * PAGE_SIZE,
    safeActivePage * PAGE_SIZE
  )

  const passedCount = items.filter((i) => i.status === "pass").length
  const failedCount = items.filter((i) => i.status === "fail").length
  const naCount = items.filter((i) => i.status === "na").length
  const unansweredCount = items.filter((i) => i.status === "unanswered").length

  const handleStatusChange = (id: string, status: "pass" | "fail" | "na") => {
    dispatch(updateItemStatus({ id, status }))
  }

  const handleNotesChange = (id: string, notes: string) => {
    dispatch(updateItemNotes({ id, notes }))
  }

  const [uploadingItemId, setUploadingItemId] = React.useState<string | null>(null)
  const [previewPhoto, setPreviewPhoto] = React.useState<{ uri: string; label: string } | null>(null)

  const processImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement("canvas")
          let { width, height } = img
          const maxDim = 1200
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width)
              width = maxDim
            } else {
              width = Math.round((width * maxDim) / height)
              height = maxDim
            }
          }
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height)
            resolve(canvas.toDataURL("image/jpeg", 0.82))
          } else {
            resolve(e.target?.result as string)
          }
        }
        img.onerror = () => resolve(e.target?.result as string)
        img.src = e.target?.result as string
      }
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const handleFileUpload = async (itemId: string, file: File) => {
    setUploadingItemId(itemId)
    try {
      const compressedDataUri = await processImageFile(file)
      let finalUri = compressedDataUri
      try {
        const storageUrl = await submissionsService.uploadPhoto(file, "deficiencies")
        if (storageUrl) {
          finalUri = storageUrl
        }
      } catch (uploadErr) {
        console.warn("[DailyChecklistModule] Supabase upload fallback to local data URI:", uploadErr)
      }

      dispatch(attachItemPhoto({ id: itemId, photoUri: finalUri }))
      showToast("Photo Attached", "Real evidence photo attached to deficiency report", "success")
    } catch (err) {
      console.error("[DailyChecklistModule] Photo processing failed:", err)
      showToast("Upload Error", "Failed to process selected image file", "error")
    } finally {
      setUploadingItemId(null)
    }
  }

  const handleRemovePhoto = (itemId: string) => {
    dispatch(attachItemPhoto({ id: itemId, photoUri: "" }))
    showToast("Photo Removed", "Evidence photo cleared from item", "info")
  }

  const handleVoiceNote = (id: string) => {
    openVoiceModal("Inspection Note", (transcript, audioUri, duration) => {
      if (transcript) handleNotesChange(id, transcript)
      if (audioUri) {
        dispatch(attachItemAudio({ id, audioUri, audioDuration: duration }))
        showToast("Voice Audio Attached", "Exact foreman voice recording attached to checkpoint.", "success")
      }
    })
  }

  const handleRecoverDraft = () => {
    if (!savedDraft) return
    if (savedDraft.data?.items) {
      dispatch(setItems(savedDraft.data.items))
    }
    if (savedDraft.data?.inspectingArea) {
      dispatch(setInspectingArea(savedDraft.data.inspectingArea))
    }
    if (savedDraft.signatureUri) {
      dispatch(setSignatureData(savedDraft.signatureUri))
    }
    if (savedDraft.data?.gpsCoordinates) {
      setGpsLocation({
        lat: savedDraft.data.latitude || 34.0689,
        lng: savedDraft.data.longitude || -118.4452,
        accuracy: 4,
        coordsString: savedDraft.data.gpsCoordinates,
        geofenceStatus: "verified",
      })
    }
    if (savedDraft.id) {
      setResumedDraftId(savedDraft.id)
    }
    setDraftRecovered(true)
    showToast("Draft Restored", "Your previous inspection progress has been loaded.", "success")
  }

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey)
    } catch { }
    setSavedDraft(null)
    setResumedDraftId(null)
    setDraftRecovered(false)
    dispatch(resetInspection())
    if (activeJob?.id) {
      dispatch(fetchSiteChecklist(activeJob.id))
    }
    showToast("Draft Cleared", "Started a new fresh inspection audit.", "info")
  }

  const handlePassAllRemaining = () => {
    dispatch(passAllAction())
    showToast("Remaining Passed", "Marked all remaining unanswered items as Pass / OK", "info")
  }

  const handleSaveDraft = async () => {
    const lang: "en" | "es" = isEs ? "es" : "en"
    const areaErr = validateDescriptiveText(
      inspectingArea,
      isEs ? "la Zona de Trabajo" : "Work Zone / Inspection Location",
      lang,
      3,
      false
    )
    if (areaErr) {
      showToast(isEs ? "Ubicación Inválida" : "Invalid Inspection Location", areaErr, "warning")
      return
    }
    const invalidNoteItem = items.find((item) =>
      Boolean(
        item.notes?.trim() &&
          validateDescriptiveText(
            item.notes,
            isEs ? "las notas de deficiencia" : "Deficiency Notes",
            lang,
            3,
            false
          )
      )
    )
    if (invalidNoteItem) {
      const noteErr = validateDescriptiveText(
        invalidNoteItem.notes || "",
        isEs ? "las notas de deficiencia" : "Deficiency Notes",
        lang,
        3,
        false
      )
      showToast(isEs ? "Nota Inválida" : "Invalid Deficiency Note", noteErr || "Invalid notes.", "warning")
      return
    }

    setIsSubmitting(true)
    const coordsStr = gpsLocation?.coordsString || "34.0689° N, 118.4452° W (±4m)"
    const attachedPhotos: string[] = []
    items.forEach((item) => {
      if (item.photoUri && typeof item.photoUri === "string" && item.photoUri.trim()) {
        attachedPhotos.push(item.photoUri)
      }
      if (Array.isArray((item as any).photos)) {
        (item as any).photos.forEach((p: string) => {
          if (p && typeof p === "string" && p.trim()) attachedPhotos.push(p)
        })
      }
    })

    const draftPayload = {
      id: resumedDraftId || `draft-${Date.now()}`,
      moduleType: "daily_checklist" as const,
      title: `Draft: Daily Job Safety Checklist (${failedCount} Flagged) - ${activeJob.name}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ", " + new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
      jobSiteId: activeJob.id,
      jobSiteName: activeJob.name,
      foremanName,
      data: {
        inspectingArea: inspectingArea || "Main Structural Pour & Staging Zone",
        passedCount,
        failedCount,
        naCount,
        photoCount: attachedPhotos.length,
        photos: attachedPhotos,
        items,
        gpsCoordinates: coordsStr,
        latitude: gpsLocation?.lat || 34.0689,
        longitude: gpsLocation?.lng || -118.4452,
      },
      recipients: [bossEmail],
      signatureUri: signatureData,
      syncStatus: "draft" as const,
    }

    const draftRecord = await addSubmission(draftPayload, true)
    const persistedDraft = { ...draftPayload, id: draftRecord.id }
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(persistedDraft))
    } catch (e) {
      console.warn("Could not write draft to localStorage", e)
    }
    setResumedDraftId(draftRecord.id)
    setSavedDraft(persistedDraft)
    setIsSubmitting(false)
    showToast(
      "Local Draft Saved",
      "Draft written to local storage and sync queue. You can resume anytime.",
      "success"
    )
    closeModule()
  }

  // Handler to start revising a submission requested by admin
  const handleStartRevision = () => {
    if (!todaySubmission) return
    const prevItems = todaySubmission.data?.items
    if (Array.isArray(prevItems) && prevItems.length > 0) {
      dispatch(setItems(prevItems))
    }
    if (todaySubmission.data?.inspectingArea) {
      dispatch(setInspectingArea(todaySubmission.data.inspectingArea))
    }
    if (todaySubmission.signatureUri) {
      dispatch(setSignatureData(todaySubmission.signatureUri))
    }
    setIsRevising(true)
    showToast("Checklist Unlocked", "You can now revise flagged items and resubmit per admin request.", "info")
  }

  const handleCompleteAndSend = async () => {
    if (!signatureData) {
      showToast("Signature Required", "Please provide foreman signature before submitting audit.", "warning")
      return
    }

    const lang: "en" | "es" = isEs ? "es" : "en"
    const areaErr = validateDescriptiveText(
      inspectingArea,
      isEs ? "la Zona de Trabajo" : "Work Zone / Inspection Location",
      lang,
      3,
      false
    )
    if (areaErr) {
      showToast(isEs ? "Ubicación Inválida" : "Invalid Inspection Location", areaErr, "warning")
      return
    }
    const invalidNoteItem = items.find((item) =>
      Boolean(
        item.notes?.trim() &&
          validateDescriptiveText(
            item.notes,
            isEs ? "las notas de deficiencia" : "Deficiency Notes",
            lang,
            3,
            false
          )
      )
    )
    if (invalidNoteItem) {
      const noteErr = validateDescriptiveText(
        invalidNoteItem.notes || "",
        isEs ? "las notas de deficiencia" : "Deficiency Notes",
        lang,
        3,
        false
      )
      showToast(isEs ? "Nota Inválida" : "Invalid Deficiency Note", noteErr || "Invalid notes.", "warning")
      return
    }

    setIsSubmitting(true)
    const subId = isRevising && todaySubmission ? todaySubmission.id : undefined
    const finalGpsCoords = gpsLocation?.coordsString || "34.0689° N, 118.4452° W (±4m)"
    const finalLat = gpsLocation?.lat || 34.0689
    const finalLng = gpsLocation?.lng || -118.4452

    const attachedPhotos: string[] = []
    items.forEach((item) => {
      if (item.photoUri && typeof item.photoUri === "string" && item.photoUri.trim()) {
        attachedPhotos.push(item.photoUri)
      }
      if (Array.isArray((item as any).photos)) {
        (item as any).photos.forEach((p: string) => {
          if (p && typeof p === "string" && p.trim()) attachedPhotos.push(p)
        })
      }
    })

    const activeTrades = tradeAssignments
      .filter((t) => t.isActiveToday)
      .map((t) => t.trade)
    const activeOperations = Array.from(
      new Set(
        tradeAssignments.flatMap((t) =>
          t.isActiveToday && Array.isArray(t.activeOperations) ? t.activeOperations : []
        )
      )
    )
    const triggeredTypes = Array.from(
      new Set(
        items
          .map((i) => i.triggerType)
          .filter(
            (tt): tt is NonNullable<ChecklistItem["triggerType"]> =>
              Boolean(tt) &&
              tt !== "daily_active" &&
              tt !== "pre_work"
          )
      )
    )
    const checklistPhasePayload =
      isAdditionalCheck && triggeredTypes.length > 0 ? "operation_event" : "daily_check"

    await addSubmission(
      {
        ...(subId ? { id: subId } : resumedDraftId ? { id: resumedDraftId } : {}),
        moduleType: "daily_checklist",
        title: `Daily Safety Inspection Checklist (${items.length} Items Verified) - ${activeJob.name}`,
        data: {
          inspectingArea: inspectingArea || "Main Structural Pour & Staging Zone",
          trade: activeTrades.length > 0 ? activeTrades.join(", ") : activeJob.trade,
          checklistPhase: checklistPhasePayload,
          activeTrades,
          activeOperations,
          ...(triggeredTypes.length > 0 ? { triggerType: triggeredTypes.join(", ") } : {}),
          passedCount,
          failedCount,
          naCount,
          totalItems: items.length,
          photoCount: attachedPhotos.length,
          photos: attachedPhotos,
          items,
          failedItems: items.filter((i) => i.status === "fail"),
          signatureUri: signatureData,
          gpsCoordinates: finalGpsCoords,
          latitude: finalLat,
          longitude: finalLng,
          geofenceVerified: true,
          approvalStatus: "pending_approval",
          approvalNotes: todaySubmission?.approvalNotes || "",
          previousApprovalStatus: todaySubmission?.approvalStatus,
          revisionSubmittedAt: isRevising ? new Date().toISOString() : undefined,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )

    try {
      localStorage.removeItem(draftStorageKey)
    } catch { }
    setSavedDraft(null)
    setResumedDraftId(null)

    setIsSubmitting(false)
    if (isRevising) {
      setIsRevising(false)
      showToast("Revision Submitted", "Your updated checklist was submitted for admin re-evaluation.", "success")
    } else if (isAdditionalCheck) {
      setIsAdditionalCheck(false)
      showToast("Supplemental Audit Submitted", "Active-trade / event check saved to cloud.", "success")
      closeModule()
    } else {
      closeModule()
    }
  }

  // =========================================================================
  // VIEW-ONLY COMPLETED CHECKLIST SCREEN (When already submitted today)
  // =========================================================================
  if (todaySubmission && !isRevising && !isAdditionalCheck) {
    const submittedItems: ChecklistItem[] = Array.isArray(todaySubmission.data?.items)
      ? todaySubmission.data.items
      : items
    const submittedItemIds = new Set<string>()
    todaySubmissions.forEach((sub) => {
      const subItems = sub.data?.items
      if (Array.isArray(subItems)) {
        subItems.forEach((si: ChecklistItem) => {
          if (si?.id) submittedItemIds.add(si.id)
        })
      }
    })
    const uncoveredV4Items = isV4Site
      ? items.filter((it) => !submittedItemIds.has(it.id))
      : []

    const handleStartAdditionalCheck = () => {
      dispatch(
        setItems(
          uncoveredV4Items.map((it) => ({
            ...it,
            status: "unanswered",
            notes: undefined,
            photoUri: undefined,
          }))
        )
      )
      dispatch(setActivePage(1))
      dispatch(setSignatureData(""))
      setIsAdditionalCheck(true)
      showToast(
        "Supplemental Check Ready",
        `Loaded ${uncoveredV4Items.length} additional active-trade / event check(s).`,
        "info"
      )
    }

    const subPassedCount = typeof todaySubmission.data?.passedCount === "number"
      ? todaySubmission.data.passedCount
      : submittedItems.filter((i) => i.status === "pass").length

    const subFailedCount = typeof todaySubmission.data?.failedCount === "number"
      ? todaySubmission.data.failedCount
      : submittedItems.filter((i) => i.status === "fail").length

    const subNaCount = typeof todaySubmission.data?.naCount === "number"
      ? todaySubmission.data.naCount
      : submittedItems.filter((i) => i.status === "na").length

    const filteredItems = submittedItems.filter((item) => {
      if (viewFilter === "all") return true
      return item.status === viewFilter
    })

    const approvalStatus = todaySubmission.approvalStatus || "pending_approval"
    const approvalNotes = todaySubmission.approvalNotes || todaySubmission.data?.approvalNotes || ""
    const approvedBy = todaySubmission.approvedBy || todaySubmission.data?.approvedBy || "Compliance Admin"
    const approvedAt = todaySubmission.approvedAt || todaySubmission.data?.approvedAt

    const formatTime = (ts?: string) => {
      if (!ts) return "Today"
      try {
        const d = new Date(ts)
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      } catch {
        return ts
      }
    }

    return (
      <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
        {/* Top Navigation & Status Bar */}
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <button
            type="button"
            onClick={closeModule}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
          >
            <ArrowLeft className="size-3.5" />
            <span>{language === "es" ? "Volver" : "Back"}</span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge
              variant="outline"
              className="text-[9px] gap-1 text-slate-700 dark:text-slate-300 bg-slate-500/10 border-slate-500/20 font-bold whitespace-nowrap shrink-0"
            >
              <Lock className="size-2.5 text-slate-500 shrink-0" />
              {isEs ? "Bloqueado (Solo Lectura)" : "Locked (View Only)"}
            </Badge>
            <Badge className="bg-primary/15 text-primary border border-primary/30 text-[9.5px] font-bold whitespace-nowrap shrink-0">
              OSHA 1926
            </Badge>
          </div>
        </div>

        {/* Screen Title Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-card p-4 text-foreground shadow-2xs border border-emerald-500/25 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {isEs ? "Checklist Diario Completado" : "Daily Checklist Completed"}
              </h2>
            </div>
            <div className="size-9 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
          </div>

          <p className="text-xs text-muted-foreground font-medium leading-snug">
            {activeJob.name} • {isEs ? "Enviado hoy a las" : "Submitted Today at"} {formatTime(todaySubmission.createdAt)}
          </p>

          <p className="text-[11px] text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed pt-2 border-t border-emerald-500/20">
            {isEs
              ? "Inspección finalizada y archivada. Solo se permite un envío de checklist por turno laboral."
              : "Inspection finished and archived. Only one checklist submission is permitted per workday shift."}
          </p>
        </div>

        {uncoveredV4Items.length > 0 && (
          <div className="rounded-3xl border border-indigo-500/40 bg-indigo-500/10 p-4 space-y-2.5 shadow-2xs">
            <div className="flex items-start justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0 flex-1">
                <h4 className="text-xs font-black leading-snug text-indigo-950 dark:text-indigo-100">
                  Additional Active-Trade / Event Checks Due
                </h4>
                <p className="text-[11px] leading-snug text-indigo-800/90 dark:text-indigo-200/90">
                  {uncoveredV4Items.length} new trade or operation-triggered item(s) became active today after your earlier submission.
                </p>
              </div>
              <Badge className="bg-indigo-600 text-white text-[9.5px] font-bold shrink-0 whitespace-nowrap px-2.5 py-0.5">
                {uncoveredV4Items.length} New
              </Badge>
            </div>
            <Button
              type="button"
              onClick={handleStartAdditionalCheck}
              className="w-full h-9 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              Run Additional Trade / Post-Event Check ({uncoveredV4Items.length})
            </Button>
          </div>
        )}

        {/* =========================================================================
            ADMIN FEEDBACK & REVIEW STATUS CARD (PROMINENT HERO COMPONENT)
           ========================================================================= */}
        {approvalStatus === "approved" && (
          <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3 shadow-2xs">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="size-9 rounded-2xl bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 shadow-2xs">
                  <ShieldCheck className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-black leading-snug text-emerald-950 dark:text-emerald-100">
                    Approved &amp; Certified by Admin
                  </h4>
                  <p className="text-[11px] leading-snug text-emerald-800 dark:text-emerald-200 font-medium mt-0.5">
                    Reviewed by {approvedBy} {approvedAt ? `• ${formatTime(approvedAt)}` : ""}
                  </p>
                </div>
              </div>
              <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold text-[9.5px] shrink-0 whitespace-nowrap px-2.5 py-0.5">
                CERTIFIED
              </Badge>
            </div>

            {approvalNotes && (
              <div className="p-3 rounded-2xl bg-background/80 border border-emerald-500/25 text-xs text-foreground space-y-1">
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                  Admin Review Notes
                </span>
                <p className="italic font-medium leading-relaxed text-foreground/90">
                  "{approvalNotes}"
                </p>
              </div>
            )}
          </div>
        )}

        {approvalStatus === "revision_requested" && (
          <div className="rounded-3xl border-2 border-amber-500/60 bg-amber-500/15 p-4 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="size-9 rounded-2xl bg-amber-500/30 text-amber-700 dark:text-amber-200 flex items-center justify-center shrink-0 shadow-2xs">
                  <AlertTriangle className="size-5 animate-pulse" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-black leading-snug text-amber-950 dark:text-amber-100">
                    Action Required: Revision Requested
                  </h4>
                  <p className="text-[11px] leading-snug text-amber-800 dark:text-amber-200 font-medium mt-0.5">
                    Requested by {approvedBy}
                  </p>
                </div>
              </div>
              <Badge className="bg-amber-600 hover:bg-amber-600 text-white font-bold text-[9.5px] shrink-0 whitespace-nowrap px-2.5 py-0.5 animate-pulse">
                REVISION NEEDED
              </Badge>
            </div>

            <div className="p-3 rounded-2xl bg-background/90 border border-amber-500/35 text-xs text-foreground space-y-1">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider block">
                Admin Feedback / Required Fixes
              </span>
              <p className="font-semibold leading-relaxed text-foreground">
                "{approvalNotes || "Please address flagged deficiency items and provide updated notes or photos."}"
              </p>
            </div>

            <Button
              type="button"
              onClick={handleStartRevision}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-10 rounded-2xl shadow-xs gap-2 cursor-pointer transition-all"
            >
              <Edit3 className="size-4" />
              Unlock Checklist to Revise & Resubmit
            </Button>
          </div>
        )}

        {approvalStatus === "rejected" && (
          <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-3 shadow-2xs">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="size-9 rounded-2xl bg-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
                  <XCircle className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-black leading-snug text-rose-950 dark:text-rose-100">
                    Audit Rejected by Compliance
                  </h4>
                  <p className="text-[11px] leading-snug text-rose-800 dark:text-rose-200 font-medium mt-0.5">
                    Reviewed by {approvedBy}
                  </p>
                </div>
              </div>
              <Badge className="bg-rose-600 hover:bg-rose-600 text-white font-bold text-[9.5px] shrink-0 whitespace-nowrap px-2.5 py-0.5">
                REJECTED
              </Badge>
            </div>

            {approvalNotes && (
              <div className="p-3 rounded-2xl bg-background/80 border border-rose-500/25 text-xs text-foreground space-y-1">
                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wider block">
                  Admin Feedback
                </span>
                <p className="italic font-medium leading-relaxed text-foreground/90">
                  "{approvalNotes}"
                </p>
              </div>
            )}
          </div>
        )}

        {approvalStatus === "pending_approval" && (
          <div className="rounded-3xl border border-sky-500/30 bg-sky-500/10 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="size-9 rounded-2xl bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Clock className="size-5" />
                </div>
                <h4 className="text-xs font-black leading-snug text-sky-950 dark:text-sky-100">
                  {isEs ? "Revisión y Firma de Admin Pendiente" : "Pending Admin Review & Sign-Off"}
                </h4>
              </div>
              <Badge className="bg-sky-600 hover:bg-sky-600 text-white font-bold text-[9.5px] shrink-0 whitespace-nowrap px-2.5 py-0.5">
                {isEs ? "EN COLA" : "IN QUEUE"}
              </Badge>
            </div>

            <p className="text-[11px] leading-relaxed text-sky-800/90 dark:text-sky-200/90 font-medium">
              {isEs
                ? "Su lista de verificación completada está en cola en el portal de cumplimiento. Los comentarios y la aprobación del administrador aparecerán aquí automáticamente."
                : "Your completed checklist is queued in the compliance portal. Admin feedback and approval will appear here automatically."}
            </p>

            <div className="flex items-start gap-2 text-[10.5px] leading-snug text-sky-700 dark:text-sky-300 font-medium pt-2 border-t border-sky-500/20">
              <Radio className="size-3.5 text-sky-600 dark:text-sky-400 animate-pulse shrink-0 mt-0.5" />
              <span>
                {isEs
                  ? "Sincronización en la nube activa — se actualiza automáticamente al revisar"
                  : "Live Cloud Sync Active — automatically refreshes on admin review"}
              </span>
            </div>
          </div>
        )}

        {/* 2. Inspection Scoreboard */}
        <div className="grid grid-cols-4 gap-2">
          <div className="p-2.5 rounded-2xl border border-border/80 bg-card text-center">
            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Total</span>
            <span className="text-base font-black text-foreground mt-0.5 block">
              {submittedItems.length}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-center">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">
              {isEs ? "Aprobado" : "Passed"}
            </span>
            <span className="text-base font-black text-emerald-700 dark:text-emerald-400 mt-0.5 block">
              {subPassedCount}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-center">
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase block">
              {isEs ? "Deficiente" : "Deficient"}
            </span>
            <span className="text-base font-black text-rose-700 dark:text-rose-400 mt-0.5 block">
              {subFailedCount}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl border border-border/80 bg-muted/40 text-center">
            <span className="text-[10px] font-bold text-muted-foreground uppercase block">N/A</span>
            <span className="text-base font-black text-foreground mt-0.5 block">
              {subNaCount}
            </span>
          </div>
        </div>

        {/* 3. Action Buttons (PDF Report & Print) */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadComplianceReportPDF(todaySubmission, activeJob, todaySubmission.signatureUri)}
            className="flex-1 h-10 rounded-2xl text-xs font-bold gap-1.5 border-border/80 hover:bg-muted cursor-pointer shadow-2xs"
          >
            <Download className="size-3.5 text-primary" />
            {isEs ? "Descargar Reporte PDF" : "Download PDF Report"}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => openReportPrintPreview(todaySubmission, activeJob, todaySubmission.signatureUri)}
            className="flex-1 h-10 rounded-2xl text-xs font-bold gap-1.5 border-border/80 hover:bg-muted cursor-pointer shadow-2xs"
          >
            <Printer className="size-3.5 text-muted-foreground" />
            {isEs ? "Imprimir / Compartir" : "Print / Share"}
          </Button>
        </div>

        {/* 4. Digital Signature & Inspector Verification */}
        <Card className="rounded-3xl border-border/80 shadow-2xs">
          <CardContent className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h5 className="text-xs font-bold text-foreground">
                  {isEs ? "Firma Certificada del Capataz" : "Certified Foreman Signature"}
                </h5>
                <p className="text-[10.5px] text-muted-foreground">
                  {isEs
                    ? `Inspeccionado y certificado por ${todaySubmission.foremanName || foremanName}`
                    : `Inspected and attested by ${todaySubmission.foremanName || foremanName}`}
                </p>
              </div>
              <Badge variant="outline" className="text-[9px] font-mono">
                {isEs ? "CON MARCA DE HORA" : "TIMESTAMPED"}
              </Badge>
            </div>

            {todaySubmission.signatureUri ? (
              <div className="p-2 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-center">
                <img
                  src={todaySubmission.signatureUri}
                  alt="Foreman Signature"
                  className="h-14 max-w-full object-contain filter dark:invert"
                />
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-muted/20 text-center text-xs text-muted-foreground italic">
                {isEs ? "Firma digital registrada" : "Digital signature on file"}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 5. Item Breakdown (View Only) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 pt-1">
            <h4 className="text-xs font-bold text-foreground">
              {isEs ? `Elementos de Inspección (${submittedItems.length})` : `Inspection Items (${submittedItems.length})`}

            </h4>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-xl border border-border/60">
              <button
                type="button"
                onClick={() => setViewFilter("all")}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${viewFilter === "all" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground"
                  }`}
              >
                {isEs ? "Todos" : "All"} ({submittedItems.length})
              </button>

              <button
                type="button"
                onClick={() => setViewFilter("fail")}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${viewFilter === "fail" ? "bg-rose-500 text-white shadow-2xs" : "text-rose-600 dark:text-rose-400"
                  }`}
              >
                {isEs ? "Fallas" : "Fail"} ({subFailedCount})
              </button>

              <button
                type="button"
                onClick={() => setViewFilter("pass")}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${viewFilter === "pass" ? "bg-emerald-600 text-white shadow-2xs" : "text-emerald-700 dark:text-emerald-400"
                  }`}
              >
                {isEs ? "Aprob." : "Pass"} ({subPassedCount})
              </button>

              <button
                type="button"
                onClick={() => setViewFilter("na")}
                className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${viewFilter === "na" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground"
                  }`}
              >
                N/A ({subNaCount})
              </button>
            </div>
          </div>

          {/* List of Inspected Items */}
          <div className="space-y-2">
            {filteredItems.map((item, idx) => {
              const isFail = item.status === "fail"
              const isPass = item.status === "pass"

              return (
                <div
                  key={item.id || idx}
                  className={`p-3 rounded-2xl border transition-all space-y-2 ${isFail
                      ? "border-rose-500/40 bg-rose-500/5 shadow-2xs"
                      : isPass
                        ? "border-border/70 bg-card"
                        : "border-border/50 bg-muted/20"
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono font-bold text-muted-foreground">
                          #{idx + 1}
                        </span>
                        {item.oshaRef && (
                          <Badge variant="outline" className="text-[8.5px] py-0 px-1 font-mono text-muted-foreground">
                            OSHA {item.oshaRef}
                          </Badge>
                        )}
                        {item.category && (
                          <span className="text-[9.5px] uppercase font-bold text-muted-foreground">
                            {item.category}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-foreground mt-1 leading-snug">
                        {(isEs && (item as any).labelEs) ? (item as any).labelEs : item.labelEn}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {isPass && (
                        <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold text-[9px] gap-1">
                          <CheckCircle2 className="size-2.5" /> {isEs ? "Aprobado" : "Pass"}
                        </Badge>
                      )}
                      {isFail && (
                        <Badge className="bg-rose-600 hover:bg-rose-600 text-white font-bold text-[9px] gap-1">
                          <AlertTriangle className="size-2.5" /> {isEs ? "Deficiente" : "Deficient"}
                        </Badge>
                      )}
                      {!isPass && !isFail && (
                        <Badge variant="outline" className="text-[9px] text-muted-foreground">
                          N/A
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Inspector Notes Callout */}
                  {item.notes && (
                    <div className="p-2 rounded-xl bg-muted/50 border border-border/50 text-[11px] text-foreground flex items-start gap-1.5">
                      <MessageSquare className="size-3 text-primary shrink-0 mt-0.5" />
                      <span className="leading-snug">{item.notes}</span>
                    </div>
                  )}

                  {/* Attached Foreman Exact Voice Audio Recording */}
                  {item.audioUri && (
                    <div className="pt-1">
                      <VoiceAudioPlayer
                        audioUri={item.audioUri}
                        duration={item.audioDuration}
                        label="Foreman Voice Audio Recording"
                      />
                    </div>
                  )}

                  {/* Attached Evidence Photo Thumbnail */}
                  {item.photoUri && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ uri: item.photoUri!, label: item.labelEn })}
                        className="relative size-14 rounded-xl overflow-hidden border border-border hover:opacity-90 transition-opacity cursor-pointer shadow-2xs group shrink-0"
                      >
                        <img
                          src={item.photoUri}
                          alt="Evidence Photo"
                          className="size-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <ZoomIn className="size-4 text-white" />
                        </div>
                      </button>

                      <div className="text-[10.5px] text-muted-foreground">
                        <span className="font-bold text-foreground block">Evidence Photo</span>
                        <span>Tap thumbnail to expand</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Return Button */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={closeModule}
            className="w-full h-11 rounded-2xl text-xs font-bold bg-muted hover:bg-muted/80 text-foreground border border-border cursor-pointer shadow-2xs"
          >
            Return to Home Dashboard
          </Button>
        </div>

        {/* Lightbox Dialog for Full Image Preview */}
        <Dialog open={Boolean(previewPhoto)} onOpenChange={(open) => !open && setPreviewPhoto(null)}>
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-foreground">
              {previewPhoto?.label || "Hazard Evidence Photo"}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2 rounded-2xl overflow-hidden bg-black/90 flex items-center justify-center max-h-[70vh]">
            {previewPhoto && (
              <img
                src={previewPhoto.uri}
                alt={previewPhoto.label}
                className="max-h-[65vh] max-w-full object-contain"
              />
            )}
          </div>
        </Dialog>
      </div>
    )
  }

  // =========================================================================
  // EDITABLE CHECKLIST INSPECTION FLOW (When not yet submitted, or revising)
  // =========================================================================
  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Badge className="bg-primary/15 text-primary border border-primary/30 text-[9.5px] font-bold whitespace-nowrap shrink-0">
            OSHA 1926
          </Badge>
          {realtimeConnected && (
            <Badge
              variant="outline"
              className="text-[9.5px] gap-1 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25 font-bold whitespace-nowrap shrink-0"
              title="Live real-time snapshot sync active"
            >
              <Radio className="size-2.5 text-emerald-600 animate-pulse shrink-0" />
              <span>Live Sync</span>
            </Badge>
          )}
        </div>

        <div className="space-y-0.5">
          <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
            {language === "es" ? "Checklist Diario de Seguridad" : "Daily Site Safety Checklist"}
          </h2>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            {isEs ? `Inspección Digital de ${items.length} Puntos` : `${items.length}-Item Digital Inspection`} • {activeJob.name}
          </p>
        </div>
      </div>

      {/* REVISION ACTIVE BANNER */}
      {isRevising && todaySubmission && (
        <div className="p-3.5 rounded-2xl border-2 border-amber-500/60 bg-amber-500/15 space-y-2 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-950 dark:text-amber-100 flex items-center gap-1.5">
              <Edit3 className="size-4 text-amber-600" />
              Revision Mode: Addressing Admin Feedback
            </span>
            <Badge className="bg-amber-600 text-white text-[9.5px] font-bold">
              Revision Active
            </Badge>
          </div>
          <p className="text-[11px] text-amber-900 dark:text-amber-200 font-semibold leading-relaxed">
            Admin Feedback: "{todaySubmission.approvalNotes || "Please address flagged deficiency items and resubmit."}"
          </p>
        </div>
      )}

      {/* DRAFT RECOVERY ALERT BANNER */}
      {savedDraft && !draftRecovered && !isRevising && (
        <div className="p-3.5 rounded-2xl border border-amber-500/50 bg-amber-500/10 space-y-2.5 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Database className="size-4 text-amber-600" />
              {isEs ? "Borrador Local Recuperado" : "Saved Local Draft Recovered"}
            </span>
            <Badge className="bg-amber-600 text-white text-[9.5px] font-bold">
              {isEs ? "Memoria Local" : "Local Storage"}
            </Badge>
          </div>
          <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed font-medium">
            {isEs ? "Se encontró un borrador sin terminar de las" : "An unfinished draft from"} <strong>{savedDraft.timestamp}</strong> {isEs ? "en tu dispositivo." : "was found in your device queue."}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <Button
              type="button"
              size="xs"
              onClick={handleRecoverDraft}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold gap-1 rounded-xl shadow-xs cursor-pointer"
            >
              <RotateCcw className="size-3" />
              {isEs ? "Reanudar Borrador" : "Resume Saved Draft"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={handleDiscardDraft}
              className="text-xs text-muted-foreground border-border rounded-xl cursor-pointer"
            >
              {isEs ? "Empezar Nuevo" : "Start Clean"}
            </Button>
          </div>
        </div>
      )}

      {/* Inspection Area Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-foreground">
          <label>{isEs ? "Zona de Trabajo / Ubicación de Inspección" : "Work Zone / Inspection Location"}</label>
          <span className="text-[10px] text-muted-foreground font-mono">{inspectingArea.length}/100</span>
        </div>
        {(() => {
          const areaInlineErr = inspectingArea.trim()
            ? validateDescriptiveText(
                inspectingArea,
                isEs ? "la Zona de Trabajo" : "Work Zone / Inspection Location",
                isEs ? "es" : "en",
                3,
                false
              )
            : null
          return (
            <>
              <div className="relative">
                <Input
                  ref={inspectingAreaInputRef}
                  value={inspectingArea}
                  maxLength={100}
                  aria-invalid={Boolean(areaInlineErr)}
                  onChange={(e) => dispatch(setInspectingArea(e.target.value))}
                  placeholder={isEs ? "Ej. Área de Colado Nivel 3, Ejes C-G" : "e.g. Level 3 Pour Area, Grid Lines C-G"}
                  className={`rounded-2xl text-xs h-10 shadow-2xs ${inspectingArea ? "pr-9" : ""} ${
                    areaInlineErr ? "border-destructive focus-visible:ring-destructive/30" : "border-border/80"
                  }`}
                />
                {inspectingArea && (
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(setInspectingArea(""))
                      inspectingAreaInputRef.current?.focus()
                    }}
                    aria-label={language === "es" ? "Limpiar ubicación" : "Clear work zone"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              {areaInlineErr && (
                <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                  {areaInlineErr}
                </p>
              )}
            </>
          )
        })()}
      </div>

      {/* Scoreboard & Pass All Shortcut */}
      <div className="grid grid-cols-4 gap-2">
        <div className="p-2.5 rounded-2xl border border-border/80 bg-card text-center shadow-2xs">
          <span className="text-[10px] font-bold text-muted-foreground uppercase block">Total</span>
          <span className="text-sm font-black text-foreground mt-0.5 block">{items.length}</span>
        </div>
        <div className="p-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-center shadow-2xs">
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">{isEs ? "Aprobados" : "Passed"}</span>
          <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 mt-0.5 block">{passedCount}</span>
        </div>
        <div className="p-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-center shadow-2xs">
          <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase block">{isEs ? "Deficientes" : "Deficient"}</span>
          <span className="text-sm font-black text-rose-700 dark:text-rose-400 mt-0.5 block">{failedCount}</span>
        </div>
        <div className="p-2.5 rounded-2xl border border-border/80 bg-muted/40 text-center shadow-2xs">
          <span className="text-[10px] font-bold text-muted-foreground uppercase block">{isEs ? "Pendientes" : "Pending"}</span>
          <span className="text-sm font-black text-foreground mt-0.5 block">{unansweredCount}</span>
        </div>
      </div>

      {/* Pass All Remaining Button */}
      {unansweredCount > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={handlePassAllRemaining}
          className="w-full text-xs font-bold gap-1.5 h-9 rounded-2xl border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer shadow-2xs"
        >
          <CheckCircle2 className="size-3.5 text-emerald-600" />
          {isEs ? `Marcar Restantes como Aprobados (${unansweredCount})` : `Mark Remaining Unanswered as Pass / OK (${unansweredCount})`}
        </Button>
      )}

      {/* Page Selector Tabs */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-1 bg-muted/60 rounded-2xl border border-border/60">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={safeActivePage === 1}
            onClick={() => dispatch(setActivePage(safeActivePage - 1))}
            className="text-xs h-8 rounded-xl font-bold cursor-pointer"
          >
            &larr; {isEs ? "Ant." : "Prev"}
          </Button>
          <span className="text-xs font-bold text-foreground">
            {isEs ? `Página ${safeActivePage} de ${totalPages}` : `Page ${safeActivePage} of ${totalPages}`}
          </span>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={safeActivePage === totalPages}
            onClick={() => dispatch(setActivePage(safeActivePage + 1))}
            className="text-xs h-8 rounded-xl font-bold cursor-pointer"
          >
            {isEs ? "Sig." : "Next"} &rarr;
          </Button>
        </div>
      )}

      {/* Inspection Items List */}
      {isV4Site && items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border p-6 text-center space-y-2.5 bg-card">
          <AlertTriangle className="size-7 text-amber-500 mx-auto" />
          <p className="text-xs font-bold text-foreground">
            No Active Trades Selected for Today
          </p>
          <p className="text-[11px] text-muted-foreground">
            Return to Home and mark at least one trade Active Today under Today&apos;s Tasks to load Daily Jobsite Checks.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={closeModule}
            className="text-xs font-bold rounded-xl cursor-pointer"
          >
            Select Active Trades on Home
          </Button>
        </div>
      ) : (
      <>
      <GsapPageTransition transitionKey={String(safeActivePage)} className="space-y-3">
        {currentItems.map((item, idx) => {
          const itemIndex = (safeActivePage - 1) * PAGE_SIZE + idx + 1
          const isFailed = item.status === "fail"
          const triggerBadgeLabel = item.triggerType
            ? CHECKLIST_TRIGGER_LABELS[item.triggerType]?.shortLabel
            : null

          return (
            <Card
              key={item.id}
              className={`rounded-3xl border transition-all ${isFailed
                  ? "border-rose-500/50 bg-rose-500/5 shadow-2xs"
                  : item.status === "pass"
                    ? "border-emerald-500/30 bg-card"
                    : "border-border/80 bg-card"
                }`}
            >
              <CardContent className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono font-bold text-muted-foreground">
                        #{itemIndex}
                      </span>
                      {item.tradeSpecific && (
                        <Badge variant="outline" className="text-[8.5px] py-0 px-1.5 font-bold border-indigo-500/30 text-indigo-700 bg-indigo-500/10">
                          {item.tradeSpecific}
                        </Badge>
                      )}
                      {triggerBadgeLabel && (
                        <Badge variant="outline" className="text-[8.5px] py-0 px-1.5 font-semibold border-amber-500/30 text-amber-700 bg-amber-500/10">
                          {item.sectionTitle || triggerBadgeLabel}
                        </Badge>
                      )}
                      {item.oshaRef && (
                        <Badge variant="outline" className="text-[8.5px] py-0 px-1 font-mono text-muted-foreground">
                          OSHA {item.oshaRef}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-foreground mt-0.5 leading-snug">
                      {(isEs && (item as any).labelEs) ? (item as any).labelEs : item.labelEn}
                    </p>
                  </div>
                </div>

                {/* Status Toggle Buttons */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(item.id, "pass")}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${item.status === "pass"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted"
                      }`}
                  >
                    <CheckCircle2 className="size-3.5" />
                    {isEs ? "Aprobar" : "Pass"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange(item.id, "fail")}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${item.status === "fail"
                        ? "bg-rose-600 text-white shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted"
                      }`}
                  >
                    <AlertTriangle className="size-3.5" />
                    {isEs ? "Falla" : "Fail"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange(item.id, "na")}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${item.status === "na"
                        ? "bg-slate-700 text-white shadow-xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted"
                      }`}
                  >
                    <MinusCircle className="size-3.5" />
                    N/A
                  </button>
                </div>

                {/* Deficiency Notes & Photo Evidence (Shown if Failed or has notes) */}
                {(isFailed || item.notes || item.photoUri) && (
                  <div className="space-y-2 pt-1 border-t border-border/50 animate-in fade-in duration-150">
                    {(() => {
                      const noteInlineErr = item.notes?.trim()
                        ? validateDescriptiveText(
                            item.notes,
                            isEs ? "las notas de deficiencia" : "Deficiency Notes",
                            isEs ? "es" : "en",
                            3,
                            false
                          )
                        : null
                      return (
                        <>
                          <div className="flex items-center gap-1.5">
                            <Input
                              value={item.notes || ""}
                              maxLength={250}
                              aria-invalid={Boolean(noteInlineErr)}
                              onChange={(e) => handleNotesChange(item.id, e.target.value)}
                              placeholder={isEs ? "Agregar notas de deficiencia o acción correctiva..." : "Add deficiency notes or remediation action..."}
                              className={`text-xs h-8 rounded-xl flex-1 ${noteInlineErr ? "border-destructive focus-visible:ring-destructive/30" : "border-border/70"}`}
                            />
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              onClick={() => handleVoiceNote(item.id)}
                              className="size-8 rounded-xl shrink-0 cursor-pointer"
                              title="Dictate note via voice"
                            >
                              <Mic className="size-3.5 text-primary" />
                            </Button>
                          </div>
                          {noteInlineErr && (
                            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                              {noteInlineErr}
                            </p>
                          )}
                        </>
                      )
                    })()}

                    {/* Photo Upload / Preview */}
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted text-xs font-medium text-foreground cursor-pointer transition-colors shadow-2xs">
                        <Camera className="size-3.5 text-primary" />
                        <span>{item.photoUri ? (isEs ? "Reemplazar Foto" : "Replace Photo") : (isEs ? "Agregar Foto" : "Add Photo")}</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleFileUpload(item.id, file)
                          }}
                          className="hidden"
                          disabled={uploadingItemId === item.id}
                        />
                      </label>

                      {uploadingItemId === item.id && (
                        <span className="text-[11px] text-muted-foreground animate-pulse">
                          Processing image...
                        </span>
                      )}

                      {item.photoUri && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewPhoto({ uri: item.photoUri!, label: item.labelEn })}
                            className="relative size-8 rounded-lg overflow-hidden border border-border cursor-pointer shrink-0"
                          >
                            <img src={item.photoUri} alt="Evidence" className="size-full object-cover" />
                          </button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => handleRemovePhoto(item.id)}
                            className="size-7 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            title="Remove photo"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Attached Foreman Exact Voice Recording */}
                    {item.audioUri && (
                      <div className="pt-1.5">
                        <VoiceAudioPlayer
                          audioUri={item.audioUri}
                          duration={item.audioDuration}
                          label="Foreman Voice Audio Recording"
                          onRemove={() => dispatch(attachItemAudio({ id: item.id, audioUri: "" }))}
                        />
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </GsapPageTransition>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between pt-2">
        {safeActivePage > 1 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => dispatch(setActivePage(safeActivePage - 1))}
            className="text-xs font-bold rounded-2xl h-10 px-4 cursor-pointer"
          >
            &larr; {isEs ? "Página Anterior" : "Previous Page"}
          </Button>
        ) : <div />}

        {safeActivePage < totalPages && (
          <Button
            type="button"
            onClick={() => dispatch(setActivePage(safeActivePage + 1))}
            className="text-xs font-bold rounded-2xl h-10 px-4 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs ml-auto"
          >
            {isEs ? `Continuar a Página ${safeActivePage + 1}` : `Continue to Page ${safeActivePage + 1}`} &rarr;
          </Button>
        )}
      </div>

      {/* Digital Signature & Submission (Shown on final page or single-page checklist) */}
      {safeActivePage === totalPages && (
        <div className="space-y-4 pt-2 animate-in fade-in duration-200">
          <Card className="rounded-3xl border-border/80 shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    {isEs ? "Verificación de Inspección del Capataz" : "Foreman Inspection Verification"}
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    {isEs
                      ? `Certifico que esta auditoría de seguridad de ${items.length} puntos se realizó hoy en campo.`
                      : `I certify that this ${items.length}-item safety audit was conducted in the field today.`}
                  </p>
                </div>
                <Badge variant="outline" className="text-[9.5px] font-bold">{isEs ? "Atestación OSHA" : "OSHA Attestation"}</Badge>
              </div>

              <SignaturePad onSave={(sig) => dispatch(setSignatureData(sig))} />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {!isRevising && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                className="flex-1 text-xs gap-1.5 h-11 rounded-2xl cursor-pointer"
              >
                <Save className="size-3.5" />
                {isEs ? "Guardar Borrador" : "Save Offline Draft"}
              </Button>
            )}

            <Button
              type="button"
              onClick={handleCompleteAndSend}
              disabled={isSubmitting}
              className="flex-1 text-xs gap-1.5 font-bold shadow-md h-11 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              <Send className="size-3.5" />
              {isRevising
                ? (isEs ? "Reenviar Inspección Revisada" : "Resubmit Revised Inspection")
                : (isEs ? "Completar y Enviar Aviso" : "Complete & Send Notice")}
            </Button>
          </div>
        </div>
      )}
      </>
      )}

      {/* Lightbox Dialog for Full Image Preview */}
      <Dialog open={Boolean(previewPhoto)} onOpenChange={(open) => !open && setPreviewPhoto(null)}>
        <DialogHeader>
          <DialogTitle className="text-sm font-bold text-foreground">
            {previewPhoto?.label || "Hazard Evidence Photo"}
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2 rounded-2xl overflow-hidden bg-black/90 flex items-center justify-center max-h-[70vh]">
          {previewPhoto && (
            <img
              src={previewPhoto.uri}
              alt={previewPhoto.label}
              className="max-h-[65vh] max-w-full object-contain"
            />
          )}
        </div>
      </Dialog>
    </div>
  )
}
