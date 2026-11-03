import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { submissionsService } from "@/services/submissionsService"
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
} from "lucide-react"

export function DailyChecklistModule() {
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()

  const {
    items,
    activePage,
    inspectingArea,
    signatureData,
    realtimeConnected,
  } = useAppSelector((state) => state.checklist)

  const {
    closeModule,
    activeJob,
    openVoiceModal,
    addSubmission,
    language,
    bossEmail,
    showToast,
  } = useApp()

  // Saved offline draft recovery state
  const [savedDraft, setSavedDraft] = React.useState<any>(() => {
    try {
      const raw = localStorage.getItem("service_safety_draft_daily_checklist")
      if (raw) return JSON.parse(raw)
    } catch {}
    return null
  })

  const [draftRecovered, setDraftRecovered] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Load site-specific checklist via Redux async thunk
  React.useEffect(() => {
    if (searchParams.get("resumeDraft") === "true" && savedDraft) {
      return
    }
    if (activeJob?.id) {
      dispatch(fetchSiteChecklist(activeJob.id))
    }
  }, [dispatch, activeJob?.id, searchParams, savedDraft])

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
      // 1. Process image to high-quality compressed data URI
      const compressedDataUri = await processImageFile(file)

      // 2. Attempt Supabase Storage upload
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
    openVoiceModal("Inspection Note", (transcript) => {
      handleNotesChange(id, transcript)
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
    setDraftRecovered(true)
    showToast("Draft Restored", "Your previous inspection progress has been loaded.", "success")
  }

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem("service_safety_draft_daily_checklist")
    } catch {}
    setSavedDraft(null)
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
    setIsSubmitting(true)
    const draftRecord = await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Draft: Daily Job Safety Checklist (${failedCount} Flagged) - ${activeJob.name}`,
        data: {
          inspectingArea: inspectingArea || "Main Work Zone",
          passedCount,
          failedCount,
          naCount,
          items,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      true
    )

    setSavedDraft(draftRecord)
    setIsSubmitting(false)
    showToast(
      "Local Draft Saved",
      "Draft stored in phone memory. Recoverable anytime after reload.",
      "success"
    )
    closeModule()
  }

  const handleCompleteAndSend = async () => {
    if (!signatureData) {
      showToast("Signature Required", "Please provide foreman signature before submitting audit.", "warning")
      return
    }

    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Daily Safety Inspection Checklist (${items.length} Items Verified) - ${activeJob.name}`,
        data: {
          inspectingArea: inspectingArea || "Main Structural Pour & Staging Zone",
          trade: activeJob.trade,
          passedCount,
          failedCount,
          naCount,
          totalItems: items.length,
          items,
          failedItems: items.filter((i) => i.status === "fail"),
          signatureUri: signatureData,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )

    try {
      localStorage.removeItem("service_safety_draft_daily_checklist")
    } catch {}

    setIsSubmitting(false)
    closeModule()
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
              {language === "es" ? "Checklist Diario de Seguridad" : "Daily Site Safety Checklist"}
            </h2>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed mt-0.5">
              {items.length}-Item Digital Inspection • {activeJob.name}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {realtimeConnected && (
              <Badge
                variant="outline"
                className="text-[9px] gap-1 text-emerald-600 bg-emerald-500/10 border-emerald-500/20"
                title="Live real-time snapshot sync active"
              >
                <Radio className="size-2.5 text-emerald-600 animate-pulse" />
                Live Sync
              </Badge>
            )}
            <Badge className="bg-primary/15 text-primary border border-primary/30 text-[9.5px] font-bold">
              OSHA 1926
            </Badge>
          </div>
        </div>
      </div>

      {/* DRAFT RECOVERY ALERT BANNER */}
      {savedDraft && !draftRecovered && (
        <div className="p-3.5 rounded-2xl border border-amber-500/50 bg-amber-500/10 space-y-2.5 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Database className="size-4 text-amber-600" />
              Saved Local Draft Recovered
            </span>
            <Badge className="bg-amber-600 text-white text-[9.5px] font-bold">
              Local Storage
            </Badge>
          </div>
          <p className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed font-medium">
            An unfinished draft from <strong>{savedDraft.timestamp}</strong> was found in your device queue.
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <Button
              type="button"
              size="xs"
              onClick={handleRecoverDraft}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold gap-1 rounded-xl shadow-xs cursor-pointer"
            >
              <RotateCcw className="size-3" />
              Resume Saved Draft
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={handleDiscardDraft}
              className="text-xs text-muted-foreground border-border rounded-xl cursor-pointer"
            >
              Start Clean
            </Button>
          </div>
        </div>
      )}

      {/* Inspection Area & Stats Card */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1">
            Jobsite Specific Inspection Area:
          </label>
          <Input
            value={inspectingArea}
            onChange={(e) => dispatch(setInspectingArea(e.target.value))}
            className="text-xs h-9 rounded-xl border-border/80"
            placeholder="e.g. Deck Level 3 East Pour Area, Foundation Trenches, West Gate"
          />
        </div>

        {/* Stats Bar with Integrated Pass Remaining Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-muted/40 p-2.5 rounded-xl border border-border/50 text-xs">
          <div className="flex items-center justify-around sm:justify-start gap-2.5">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="size-3.5" />
              {passedCount} Passed
            </span>
            <span className="text-muted-foreground/60">|</span>
            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
              <XCircle className="size-3.5" />
              {failedCount} Flagged
            </span>
            <span className="text-muted-foreground/60">|</span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <MinusCircle className="size-3.5" />
              {naCount} N/A
            </span>
          </div>

          {unansweredCount > 0 && (
            <button
              type="button"
              onClick={handlePassAllRemaining}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-2xs cursor-pointer shrink-0"
            >
              <CheckCircle2 className="size-3" />
              <span>Pass Remaining ({unansweredCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Segmented Tab Selector */}
      {totalPages === 2 ? (
        <div className="grid grid-cols-2 p-1 bg-muted/60 rounded-xl border border-border/70 text-xs">
          {[1, 2].map((pageNum) => {
            const pageItemsSlice = items.slice((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE)
            const answeredCount = pageItemsSlice.filter((i) => i.status !== "unanswered").length
            const isFirst = pageNum === 1
            const label = isFirst
              ? (language === "es" ? "EPP y Herramientas" : "Part 1 • 1-10")
              : (language === "es" ? "Caídas y Andamios" : `Part 2 • 11-${items.length}`)

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => dispatch(setActivePage(pageNum))}
                className={`py-2 px-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  safeActivePage === pageNum
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground font-medium"
                }`}
              >
                <span
                  className={`size-4.5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                    safeActivePage === pageNum
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted-foreground/20 text-muted-foreground"
                  }`}
                >
                  {pageNum}
                </span>
                <span className="truncate">{label}</span>
                <span className="text-[10px] font-mono text-muted-foreground font-normal shrink-0">
                  {answeredCount}/{pageItemsSlice.length}
                </span>
              </button>
            )
          })}
        </div>
      ) : totalPages > 2 ? (
        <div className="flex gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/70 text-xs overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {Array.from({ length: totalPages }).map((_, i) => {
            const pageNum = i + 1
            const pageItemsSlice = items.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE)
            const answeredCount = pageItemsSlice.filter((it) => it.status !== "unanswered").length
            const startIdx = i * PAGE_SIZE + 1
            const endIdx = Math.min((i + 1) * PAGE_SIZE, items.length)

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => dispatch(setActivePage(pageNum))}
                className={`py-1.5 px-3 rounded-lg transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                  safeActivePage === pageNum
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground font-medium"
                }`}
              >
                <span
                  className={`size-4 rounded-full flex items-center justify-center text-[9.5px] font-bold shrink-0 ${
                    safeActivePage === pageNum
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted-foreground/20 text-muted-foreground"
                  }`}
                >
                  {pageNum}
                </span>
                <span>Part {pageNum} ({startIdx}-{endIdx})</span>
                <span className="text-[9.5px] font-mono text-muted-foreground font-normal">
                  {answeredCount}/{pageItemsSlice.length}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}

      {/* Checklist Items for Current Page */}
      <div className="space-y-3">
        {currentItems.map((item, idx) => {
          const itemNumber = (safeActivePage - 1) * PAGE_SIZE + idx + 1
          const label = language === "es" && item.labelEs ? item.labelEs : item.labelEn
          const isFailed = item.status === "fail"
          const isPassed = item.status === "pass"

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 transition-all space-y-3 ${
                isFailed
                  ? "border-rose-500/50 bg-rose-500/5 shadow-xs"
                  : isPassed
                  ? "border-emerald-500/30 bg-card hover:border-emerald-500/50"
                  : "border-border/80 bg-muted/20"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-muted text-[11px] font-bold text-muted-foreground font-mono mt-0.5">
                    {itemNumber}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-foreground leading-snug">
                      {label}
                    </p>
                    {item.oshaRef && (
                      <span className="text-[9.5px] font-mono text-muted-foreground block">
                        Standard: {item.oshaRef}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Toggle Buttons: Pass / Fail / N/A */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleStatusChange(item.id, "pass")}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    item.status === "pass"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <CheckCircle2 className="size-3.5" />
                  Pass / OK
                </button>

                <button
                  type="button"
                  onClick={() => handleStatusChange(item.id, "fail")}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                    item.status === "fail"
                      ? "bg-rose-600 text-white shadow-xs animate-in zoom-in-95"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <XCircle className="size-3.5 shrink-0" />
                  {language === "es" ? "Reportar" : "Flag"}
                </button>

                <button
                  type="button"
                  onClick={() => handleStatusChange(item.id, "na")}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    item.status === "na"
                      ? "bg-slate-600 text-white shadow-xs"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <MinusCircle className="size-3.5" />
                  N/A
                </button>
              </div>

              {/* If Failed: Show Photo Upload, Deficiency Notes & Voice Assistant */}
              {isFailed && (
                <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 space-y-2.5 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between text-xs text-rose-700 dark:text-rose-400 font-bold">
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="size-3.5" />
                      Deficiency Action Required
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => handleVoiceNote(item.id)}
                      className="h-6 text-[10px] text-rose-700 dark:text-rose-400 gap-1 hover:bg-rose-500/20"
                    >
                      <Mic className="size-3" />
                      Voice Note
                    </Button>
                  </div>

                  <Input
                    placeholder="Describe hazard condition & immediate corrective action..."
                    value={item.notes || ""}
                    onChange={(e) => handleNotesChange(item.id, e.target.value)}
                    className="text-xs bg-background/90 rounded-xl"
                  />

                  {/* Real File Upload & Photo Attachment */}
                  <div className="pt-1">
                    <input
                      type="file"
                      id={`photo-input-${item.id}`}
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          handleFileUpload(item.id, file)
                        }
                        e.target.value = ""
                      }}
                    />

                    {item.photoUri ? (
                      <div className="flex items-center justify-between p-2 rounded-xl bg-background/80 border border-emerald-500/30 gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="size-11 rounded-lg border border-border overflow-hidden bg-muted shrink-0 cursor-pointer relative group"
                            onClick={() => setPreviewPhoto({ uri: item.photoUri!, label: item.labelEn })}
                            title="Click to view full photo"
                          >
                            <img
                              src={item.photoUri}
                              alt="Deficiency"
                              className="size-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <ZoomIn className="size-3.5" />
                            </div>
                          </div>
                          <div className="min-w-0 text-left">
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block truncate flex items-center gap-1">
                              <CheckCircle2 className="size-3 shrink-0" />
                              Hazard Photo Attached
                            </span>
                            <span className="text-[10px] text-muted-foreground block truncate">
                              Tap thumbnail to preview
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <label
                            htmlFor={`photo-input-${item.id}`}
                            className="h-7 px-2 text-[11px] font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground flex items-center gap-1 cursor-pointer transition-colors"
                            title="Replace photo"
                          >
                            <Camera className="size-3 text-primary" />
                            <span>Retake</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(item.id)}
                            className="h-7 px-2 text-[11px] font-medium rounded-lg text-rose-600 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer transition-colors"
                            title="Remove photo"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`photo-input-${item.id}`}
                          className={`h-8 px-3 text-xs font-semibold rounded-xl border border-rose-300 dark:border-rose-800 bg-background hover:bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                            uploadingItemId === item.id ? "opacity-60 pointer-events-none" : ""
                          }`}
                        >
                          {uploadingItemId === item.id ? (
                            <>
                              <div className="size-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                              <span>Uploading photo...</span>
                            </>
                          ) : (
                            <>
                              <Camera className="size-3.5 text-rose-600" />
                              <span>Snap / Attach Photo</span>
                            </>
                          )}
                        </label>
                        <span className="text-[10px] text-muted-foreground italic">
                          Real device photo upload
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Page Switcher Navigation */}
      <div className="flex items-center justify-between pt-2 gap-2">
        {safeActivePage > 1 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => dispatch(setActivePage(Math.max(1, safeActivePage - 1)))}
            className="flex-1 text-xs gap-1 rounded-2xl h-11"
          >
            &larr; Previous Page
          </Button>
        )}

        {safeActivePage < totalPages && (
          <Button
            type="button"
            onClick={() => dispatch(setActivePage(Math.min(totalPages, safeActivePage + 1)))}
            className="flex-1 text-xs font-bold gap-1 rounded-2xl h-11"
          >
            Continue to Page {safeActivePage + 1} &rarr;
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
                    Foreman Inspection Verification
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    I certify that this {items.length}-item safety audit was conducted in the field today.
                  </p>
                </div>
                <Badge variant="outline" className="text-[9.5px] font-bold">OSHA Attestation</Badge>
              </div>

              <SignaturePad onSave={(sig) => dispatch(setSignatureData(sig))} />
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="flex-1 text-xs gap-1.5 h-11 rounded-2xl cursor-pointer"
            >
              <Save className="size-3.5" />
              Save Offline Draft
            </Button>
            <Button
              type="button"
              onClick={handleCompleteAndSend}
              disabled={isSubmitting}
              className="flex-1 text-xs gap-1.5 font-bold shadow-md h-11 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              <Send className="size-3.5" />
              Complete & Send Notice
            </Button>
          </div>
        </div>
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