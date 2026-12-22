import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { validateDescriptiveText } from "@/lib/utils"
import { VoiceAudioPlayer } from "@/components/common/VoiceAudioPlayer"
import type { SubmissionRecord } from "@/types"
import { submissionsService } from "@/services/submissionsService"
import { checklistV4Service } from "@/services/checklistV4Service"
import { store } from "@/store"
import { fetchSiteV4State } from "@/store/checklistSlice"
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Mic,
  ShieldCheck,
  AlertTriangle,
  Camera,
  ChevronDown,
  Check,
  Wrench,
  ShieldAlert,
  Send,
  Plus,
  Clock,
  Building,
  User,
  Award,
  Filter,
  Eye,
  FileCheck2,
  X,
  ExternalLink,
  Upload,
  Trash2,
  ZoomIn,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react"

export function NearMissModule() {
  const {
    closeModule,
    activeJob,
    bossEmail,
    foremanName,
    companyName,
    role,
    submissions,
    updateSubmission,
    openVoiceModal,
    addSubmission,
    language,
    showToast,
  } = useApp()

  // Tab State: Boss defaults to "monitor", Foreman defaults to "new"
  const [activeTab, setActiveTab] = React.useState<"new" | "monitor" | "my_reports">(
    role === "boss" ? "monitor" : "new"
  )

  // Intake Form States
  const [hazardCategory, setHazardCategory] = React.useState("")
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false)

  const categories = [
    "Fall Hazard / Unprotected Opening",
    "Housekeeping / Trip & Impalement",
    "Electrical / GFCI / Cord Damage",
    "Struck-by / Heavy Equipment",
    "Chemical / Silica Exposure",
    "Scaffolding / Ladder Defect",
    "Excavation / Cave-in Risk",
    "PPE Deficiency",
    "Hot Work",
    "Heat or Severe Weather",
    "Other / Unsure",
  ]

  const [severity, setSeverity] = React.useState<"low" | "medium" | "high" | "critical">("medium")
  const [resolvedInField, setResolvedInField] = React.useState(true)
  const [description, setDescription] = React.useState("")
  const [descAudioUri, setDescAudioUri] = React.useState("")
  const [descAudioDuration, setDescAudioDuration] = React.useState<number | undefined>(undefined)
  const [correctiveAction, setCorrectiveAction] = React.useState("")
  const [actionAudioUri, setActionAudioUri] = React.useState("")
  const [actionAudioDuration, setActionAudioDuration] = React.useState<number | undefined>(undefined)

  // Real Photographic Evidence Upload States
  const [beforePhotoUrl, setBeforePhotoUrl] = React.useState<string | null>(null)
  const [beforePhotoMeta, setBeforePhotoMeta] = React.useState<{ name: string; size: string; timestamp: string } | null>(null)
  const [afterPhotoUrl, setAfterPhotoUrl] = React.useState<string | null>(null)
  const [afterPhotoMeta, setAfterPhotoMeta] = React.useState<{ name: string; size: string; timestamp: string } | null>(null)
  const [uploadingType, setUploadingType] = React.useState<"before" | "after" | null>(null)
  const [isDraggingBefore, setIsDraggingBefore] = React.useState(false)
  const [isDraggingAfter, setIsDraggingAfter] = React.useState(false)

  const beforeFileInputRef = React.useRef<HTMLInputElement>(null)
  const afterFileInputRef = React.useRef<HTMLInputElement>(null)

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Boss Monitor States
  const [monitorFilter, setMonitorFilter] = React.useState<"all" | "needs_action" | "resolved">("all")
  const [selectedNearMiss, setSelectedNearMiss] = React.useState<SubmissionRecord | null>(null)
  const [bossNotes, setBossNotes] = React.useState("")
  const [assignedSubcontractor, setAssignedSubcontractor] = React.useState("")
  const [isProcessingBossAction, setIsProcessingBossAction] = React.useState(false)

  // Photo enlargement modal
  const [enlargedPhoto, setEnlargedPhoto] = React.useState<{ url: string; title: string } | null>(null)

  // Filtered near-miss submissions
  const allNearMisses = React.useMemo(() => {
    return submissions.filter((s) => s.moduleType === "near_miss")
  }, [submissions])

  const myNearMisses = React.useMemo(() => {
    if (!foremanName) return allNearMisses
    return allNearMisses.filter(
      (s) => s.foremanName?.toLowerCase() === foremanName.toLowerCase() || s.data?.foremanName === foremanName
    )
  }, [allNearMisses, foremanName])

  const filteredMonitorList = React.useMemo(() => {
    return allNearMisses.filter((s) => {
      const isResolved = s.data?.resolvedInField || s.data?.resolutionStatus === "resolved_by_boss" || s.data?.resolutionStatus === "closed_by_admin"
      if (monitorFilter === "needs_action") return !isResolved
      if (monitorFilter === "resolved") return isResolved
      return true
    })
  }, [allNearMisses, monitorFilter])

  // Canvas Image Compression & Processing Helper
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
            resolve(canvas.toDataURL("image/jpeg", 0.85))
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

  // Real File Upload Handler (supports local camera capture & gallery/file select)
  const handleFileSelected = async (type: "before" | "after", file: File) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      showToast("Invalid File", "Please select an image file (JPG, PNG, WebP, HEIC).", "warning")
      return
    }

    setUploadingType(type)
    try {
      const compressedDataUri = await processImageFile(file)
      let finalUri = compressedDataUri

      // Attempt cloud upload if storage is configured
      try {
        const cloudUrl = await submissionsService.uploadPhoto(file, "near_miss")
        if (cloudUrl) finalUri = cloudUrl
      } catch {
        // Silently use compressedDataUri on offline or missing bucket
      }

      const meta = {
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }

      if (type === "before") {
        setBeforePhotoUrl(finalUri)
        setBeforePhotoMeta(meta)
      } else {
        setAfterPhotoUrl(finalUri)
        setAfterPhotoMeta(meta)
      }

      showToast(
        "Photo Uploaded",
        `${type === "before" ? "Hazard condition photo" : "Remediated condition photo"} attached and timestamped.`,
        "success"
      )
    } catch (err: any) {
      console.error("[NearMissModule] Upload error:", err)
      showToast("Upload Failed", "Could not process image file. Please try again.", "error")
    } finally {
      setUploadingType(null)
    }
  }

  const handleVoiceDesc = () => {
    openVoiceModal("Hazard Observation Narrative", (text, audioUri, duration) => {
      if (audioUri) {
        setDescAudioUri(audioUri)
        setDescAudioDuration(duration)
        showToast(
          language === "es" ? "Nota de voz adjunta" : "Voice Note Attached",
          language === "es" ? "Audio de observación adjunto al reporte." : "Observation voice recording attached to report.",
          "success"
        )
      } else if (text) {
        setDescription(text)
      }
    })
  }

  const handleVoiceAction = () => {
    openVoiceModal("Corrective Action Taken", (text, audioUri, duration) => {
      if (audioUri) {
        setActionAudioUri(audioUri)
        setActionAudioDuration(duration)
        showToast(
          language === "es" ? "Nota de voz adjunta" : "Voice Note Attached",
          language === "es" ? "Audio de acción correctiva adjunto." : "Corrective action voice recording attached.",
          "success"
        )
      } else if (text) {
        setCorrectiveAction(text)
      }
    })
  }

  const handleLoadSample = () => {
    setHazardCategory("Fall Hazard / Unprotected Opening")
    setDescription(
      "Unsecured 3/4-inch plywood cover over 2x2 ft HVAC duct opening was displaced by forklift traffic. Worker almost stepped through."
    )
    setCorrectiveAction(
      "Re-centered plywood cover, screwed into concrete deck, painted fluorescent orange with 'HOLE / HOYO' warning label."
    )
    setBeforePhotoUrl("https://images.unsplash.com/photo-1541888946425-d0fbb186c5f8?auto=format&fit=crop&w=800&q=80")
    setBeforePhotoMeta({
      name: "hvac_penetration_hazard.jpg",
      size: "1.4 MB",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    })
    setAfterPhotoUrl("https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80")
    setAfterPhotoMeta({
      name: "plywood_remediated_secure.jpg",
      size: "1.2 MB",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    })
    setSeverity("high")
    setResolvedInField(true)
    showToast("Sample Data Loaded", "Populated example near-miss report with genuine photos.", "info")
  }

  const handleSubmit = async () => {
    if (!hazardCategory) {
      showToast("Hazard Category Required", "Please select a hazard category.", "warning")
      return
    }

    const lang: "en" | "es" = language === "es" ? "es" : "en"
    const descErr = validateDescriptiveText(
      description,
      language === "es" ? "la descripción" : "Observation Description",
      lang,
      10,
      !descAudioUri
    )
    if (descErr) {
      showToast(
        hazardCategory === "Other / Unsure" ? "Hazard Description Invalid" : "Description Invalid",
        descErr,
        "warning"
      )
      return
    }

    if (resolvedInField) {
      const actionErr = validateDescriptiveText(
        correctiveAction,
        language === "es" ? "la acción correctiva" : "Corrective Action",
        lang,
        8,
        !actionAudioUri
      )
      if (actionErr) {
        showToast("Corrective Action Invalid", actionErr, "warning")
        return
      }
    }

    setIsSubmitting(true)
    try {
      const resolutionStatus = resolvedInField ? "resolved_on_site" : "pending_boss_action"

      const created = await addSubmission({
        moduleType: "near_miss",
        title: `Near-Miss: ${hazardCategory} (${activeJob?.name || "Active Jobsite"})`,
        data: {
          category: hazardCategory,
          severity,
          description: description.trim() || (descAudioUri ? (language === "es" ? "[Nota de voz adjunta]" : "[Voice Note Attached]") : ""),
          descriptionAudioUri: descAudioUri || null,
          descriptionAudioDuration: descAudioDuration || null,
          correctiveAction: resolvedInField
            ? correctiveAction.trim() || (actionAudioUri ? (language === "es" ? "[Nota de voz adjunta]" : "[Voice Note Attached]") : "")
            : "Pending contractor/boss remediation order",
          correctiveActionAudioUri: resolvedInField ? (actionAudioUri || null) : null,
          correctiveActionAudioDuration: resolvedInField ? (actionAudioDuration || null) : null,
          hasBeforePhoto: Boolean(beforePhotoUrl),
          beforePhotoUrl: beforePhotoUrl || null,
          beforePhotoMeta: beforePhotoMeta || null,
          hasAfterPhoto: Boolean(resolvedInField && afterPhotoUrl),
          afterPhotoUrl: resolvedInField ? (afterPhotoUrl || null) : null,
          afterPhotoMeta: resolvedInField ? (afterPhotoMeta || null) : null,
          resolvedInField,
          resolutionStatus,
          reportedByRole: role,
          foremanName: foremanName || "Field Foreman",
          goodCatchAwarded: false,
          reportedAt: new Date().toISOString(),
          jobSiteName: activeJob?.name,
        },
        recipients: [bossEmail, "safety@titanconcrete-ca.com"].filter(Boolean),
      })

      if (activeJob?.id) {
        const triggered = await checklistV4Service.triggerOperationFlag(
          activeJob.id,
          "incident_or_defect",
          true,
          activeJob.assignedTrades,
          activeJob.trade
        )
        if (triggered) {
          void store.dispatch(
            fetchSiteV4State({
              jobsiteId: activeJob.id,
              assignedTrades: activeJob.assignedTrades,
              legacyTrade: activeJob.trade,
            })
          )
        }
      }

      if (created.syncStatus === "synced") {
        showToast(
          resolvedInField ? "Near-Miss Logged & Remediation Synced" : "Hazard Escalated to Boss",
          resolvedInField
            ? "Proactive hazard mitigation recorded and counted toward jobsite safety score."
            : "Hazard alert dispatched to the Safety Team, Company Boss, and Project Superintendent.",
          "success"
        )
      }

      // Reset form
      setDescription("")
      setCorrectiveAction("")
      setBeforePhotoUrl(null)
      setBeforePhotoMeta(null)
      setAfterPhotoUrl(null)
      setAfterPhotoMeta(null)
      setActiveTab(role === "boss" ? "monitor" : "my_reports")
    } catch (err: any) {
      console.error("[NearMissModule] Submit error:", err)
      showToast("Submission Error", err?.message || "Failed to log near-miss report.", "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Boss Actions
  const handleBossResolve = async (submission: SubmissionRecord) => {
    if (!bossNotes.trim()) {
      showToast("Notes Required", "Please input boss remediation notes before resolving.", "warning")
      return
    }

    if (bossNotes.trim().length < 5) {
      showToast("Notes Too Brief", "Please provide detailed remediation notes (at least 5 characters).", "warning")
      return
    }

    setIsProcessingBossAction(true)
    try {
      await updateSubmission(submission.id, {
        data: {
          ...(submission.data || {}),
          resolutionStatus: "resolved_by_boss",
          bossNotes: bossNotes.trim(),
          assignedSubcontractor: assignedSubcontractor.trim() || "Titan In-House Safety Team",
          bossResolvedAt: new Date().toISOString(),
        },
      })

      showToast("Hazard Marked Resolved", "Boss corrective action plan saved and transmitted to safety desk.", "success")
      setSelectedNearMiss(null)
      setBossNotes("")
      setAssignedSubcontractor("")
    } catch (err: any) {
      showToast("Update Failed", err?.message || "Could not resolve hazard", "error")
    } finally {
      setIsProcessingBossAction(false)
    }
  }

  const handleAwardGoodCatch = async (submission: SubmissionRecord) => {
    try {
      await updateSubmission(submission.id, {
        data: {
          ...(submission.data || {}),
          goodCatchAwarded: true,
          goodCatchPoints: 50,
          awardedAt: new Date().toISOString(),
          awardedBy: "Company Boss / Safety Director",
        },
      })
      showToast(
        "Good Catch Recognition Awarded!",
        `Awarded 50 safety points to ${submission.foremanName || "Foreman"} for proactive hazard detection.`,
        "success"
      )
      if (selectedNearMiss?.id === submission.id) {
        setSelectedNearMiss((prev) => prev ? {
          ...prev,
          data: { ...prev.data, goodCatchAwarded: true, goodCatchPoints: 50 }
        } : null)
      }
    } catch (err: any) {
      showToast("Award Failed", err?.message, "error")
    }
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-16">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="text-[10px] uppercase font-bold font-mono">
            {role === "boss" ? "BOSS REVIEW DESK" : "FIELD FOREMAN"}
          </Badge>
          {activeTab === "new" && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleLoadSample}
              className="text-[11px] font-bold h-7 rounded-xl border-primary/30 text-primary hover:bg-primary/5"
            >
              Load Example
            </Button>
          )}
        </div>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="p-2 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
            <AlertTriangle className="size-4.5" />
          </div>
          <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[9.5px] font-bold whitespace-nowrap shrink-0">
            Proactive Safety
          </Badge>
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
            {language === "es" ? "Reportar Casi-Accidente (Near-Miss)" : "Near-Miss & Hazard Management"}
          </h2>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            {role === "boss"
              ? "Review jobsite hazard close-calls, assign contractor work orders, and award Good Catch safety recognitions."
              : "Log close-calls and immediate corrective actions to prevent accidents before injury occurs."}
          </p>
        </div>
      </div>

      {/* Role-Adaptive Segmented Tabs */}
      {role === "boss" ? (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-muted/70 border border-border/60 text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("monitor")}
            className={`py-2 px-2 rounded-xl text-center transition-all truncate cursor-pointer ${
              activeTab === "monitor"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Live Hazard Monitor ({allNearMisses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("new")}
            className={`py-2 px-2 rounded-xl text-center transition-all truncate cursor-pointer ${
              activeTab === "new"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            + Report New Hazard
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-muted/70 border border-border/60 text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("new")}
            className={`py-2 px-2 rounded-xl text-center transition-all truncate cursor-pointer ${
              activeTab === "new"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Report Hazard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("my_reports")}
            className={`py-2 px-2 rounded-xl text-center transition-all truncate cursor-pointer ${
              activeTab === "my_reports"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            My Reports ({myNearMisses.length})
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 1: INTAKE FORM (Foreman or Boss reporting new hazard) */}
      {/* ========================================================= */}
      {activeTab === "new" && (
        <div className="space-y-4">
          {/* Card 1: Category & Severity */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                1
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Hazard Classification
              </h3>
            </div>

            <div className="space-y-3">
              {/* Dropdown Category */}
              <div className="relative">
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Hazard Category:
                </label>
                <div
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-background text-xs font-semibold text-foreground cursor-pointer hover:border-primary/50 transition-all"
                >
                  <span className={hazardCategory ? "" : "text-muted-foreground"}>
                    {hazardCategory ||
                      (language === "es"
                        ? "Selecciona una categoría de peligro"
                        : "Select a hazard category")}
                  </span>
                  <ChevronDown className="size-4 text-muted-foreground" />
                </div>

                {isDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 z-30 mt-1 rounded-2xl border border-border bg-card p-1 shadow-lg space-y-0.5 max-h-56 overflow-y-auto">
                    {categories.map((cat) => (
                      <div
                        key={cat}
                        onClick={() => {
                          setHazardCategory(cat)
                          setIsDropdownOpen(false)
                        }}
                        className={`p-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                          cat === hazardCategory ? "bg-primary/10 text-primary font-bold" : "hover:bg-muted"
                        }`}
                      >
                        {cat}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Severity Selector */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  Potential Severity Level:
                </label>
                <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-muted/60 text-xs font-bold">
                  {[
                    { id: "low", label: "Low", color: "text-emerald-700 bg-background shadow-xs ring-1 ring-border" },
                    { id: "medium", label: "Med", color: "text-amber-700 bg-background shadow-xs ring-1 ring-border" },
                    { id: "high", label: "High", color: "text-orange-700 bg-background shadow-xs ring-1 ring-border" },
                    { id: "critical", label: "Crit", color: "text-rose-700 bg-background shadow-xs ring-1 ring-border" },
                  ].map((sev) => {
                    const isSelected = severity === sev.id
                    return (
                      <button
                        key={sev.id}
                        type="button"
                        onClick={() => setSeverity(sev.id as any)}
                        className={`py-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                          isSelected ? sev.color : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {sev.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Resolution Status Toggle (Fixed on Site vs Needs Boss Action) */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                2
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Current Field Status
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-muted/60 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setResolvedInField(true)}
                className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  resolvedInField
                    ? "bg-emerald-600 text-white font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <CheckCircle2 className="size-4" />
                <span>Resolved On Site</span>
              </button>
              <button
                type="button"
                onClick={() => setResolvedInField(false)}
                className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  !resolvedInField
                    ? "bg-rose-600 text-white font-bold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ShieldAlert className="size-4" />
                <span>Needs Management</span>
              </button>
            </div>

            <p className="text-[11px] text-muted-foreground leading-normal px-1">
              {resolvedInField
                ? "Select if you and your crew already neutralized the hazard (e.g., covered the hole, tagged cord)."
                : "Select if you require contractor work orders, specialized scaffolding crew, or boss intervention. No after photo is required."}
            </p>
          </div>

          {/* Card 3: Photographic Evidence (Before & After) */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                  3
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Photographic Evidence
                </h3>
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground bg-muted/70 px-2 py-0.5 rounded-full border border-border/50">
                {resolvedInField ? "Before & After" : "Before Photo Only"}
              </span>
            </div>

            {/* Hidden Real File Inputs */}
            <input
              ref={beforeFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileSelected("before", file)
                e.target.value = ""
              }}
            />
            <input
              ref={afterFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileSelected("after", file)
                e.target.value = ""
              }}
            />

            <div className={`grid ${resolvedInField ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
              {/* Before Hazard Card */}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDraggingBefore(true)
                }}
                onDragLeave={() => setIsDraggingBefore(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDraggingBefore(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) handleFileSelected("before", file)
                }}
                className={`rounded-2xl border transition-all overflow-hidden bg-card ${
                  isDraggingBefore
                    ? "border-primary ring-2 ring-primary/20 scale-[1.01]"
                    : beforePhotoUrl
                    ? "border-border shadow-xs"
                    : "border-border/80 hover:border-primary/50 shadow-2xs"
                }`}
              >
                {/* Clean Top Header Bar */}
                <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border/60">
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2 rounded-full ${beforePhotoUrl ? "bg-emerald-500 ring-2 ring-emerald-500/20" : "bg-rose-500"}`} />
                    <span className="text-[11px] font-bold text-foreground">
                      Hazard (Before)
                    </span>
                  </div>
                  {uploadingType === "before" ? (
                    <span className="text-[10px] font-semibold text-amber-600 animate-pulse">Uploading...</span>
                  ) : beforePhotoUrl ? (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="size-3" /> Attached
                    </span>
                  ) : (
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold">Required</span>
                  )}
                </div>

                {beforePhotoUrl ? (
                  <div>
                    {/* Full-bleed Photo Container with Glassmorphism Overlays */}
                    <div className="relative aspect-4/3 w-full bg-black/5 overflow-hidden group">
                      <img
                        src={beforePhotoUrl}
                        alt="Hazard Condition Before"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      {/* Top-left Zoom Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEnlargedPhoto({ url: beforePhotoUrl, title: "Hazard Condition (Before)" })
                        }}
                        className="absolute top-2 left-2 size-7 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm z-10 cursor-pointer"
                        title="Zoom Photo"
                      >
                        <ZoomIn className="size-3.5" />
                      </button>

                      {/* Top-right Quick Remove Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setBeforePhotoUrl(null)
                          setBeforePhotoMeta(null)
                        }}
                        className="absolute top-2 right-2 size-7 rounded-full bg-black/60 hover:bg-rose-600 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm z-10 cursor-pointer"
                        title="Remove Photo"
                      >
                        <X className="size-3.5" />
                      </button>

                      {/* Bottom Gradient Overlay on Hover/Touch */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 pt-6 flex items-center justify-between text-white opacity-95">
                        <span className="text-[10px] font-medium truncate max-w-[120px] drop-shadow-sm">
                          {beforePhotoMeta?.name || "hazard_condition.jpg"}
                        </span>
                        <span className="text-[9.5px] font-mono text-white/80 shrink-0">
                          {beforePhotoMeta?.size || "Ready"}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="p-2 px-2.5 bg-muted/20 border-t border-border/50 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setEnlargedPhoto({ url: beforePhotoUrl, title: "Hazard Condition (Before)" })
                        }
                        className="text-[10.5px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="size-3" />
                        <span>Preview</span>
                      </button>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => beforeFileInputRef.current?.click()}
                        className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2 cursor-pointer"
                      >
                        <RefreshCw className="size-2.5" />
                        <span>Replace</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Clean Minimal Dropzone / Tap Target */
                  <div
                    onClick={() => beforeFileInputRef.current?.click()}
                    className="aspect-4/3 flex flex-col items-center justify-center p-3 text-center cursor-pointer hover:bg-muted/30 transition-all group"
                  >
                    <div className="size-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-rose-500/15 transition-all shadow-2xs">
                      <Camera className="size-5" />
                    </div>
                    <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                      Snap or Upload Photo
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      Camera, gallery or drop
                    </span>
                  </div>
                )}
              </div>

              {/* After Remediation Card (Only if resolved on site) */}
              {resolvedInField && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingAfter(true)
                  }}
                  onDragLeave={() => setIsDraggingAfter(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingAfter(false)
                    const file = e.dataTransfer.files?.[0]
                    if (file) handleFileSelected("after", file)
                  }}
                  className={`rounded-2xl border transition-all overflow-hidden bg-card ${
                    isDraggingAfter
                      ? "border-primary ring-2 ring-primary/20 scale-[1.01]"
                      : afterPhotoUrl
                      ? "border-border shadow-xs"
                      : "border-border/80 hover:border-primary/50 shadow-2xs"
                  }`}
                >
                  {/* Clean Top Header Bar */}
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border/60">
                    <div className="flex items-center gap-1.5">
                      <span className={`size-2 rounded-full ${afterPhotoUrl ? "bg-emerald-500 ring-2 ring-emerald-500/20" : "bg-emerald-500/60"}`} />
                      <span className="text-[11px] font-bold text-foreground">
                        Fixed (After)
                      </span>
                    </div>
                    {uploadingType === "after" ? (
                      <span className="text-[10px] font-semibold text-amber-600 animate-pulse">Uploading...</span>
                    ) : afterPhotoUrl ? (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                        <CheckCircle2 className="size-3" /> Attached
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">Verification</span>
                    )}
                  </div>

                  {afterPhotoUrl ? (
                    <div>
                      {/* Full-bleed Photo Container with Glassmorphism Overlays */}
                      <div className="relative aspect-4/3 w-full bg-black/5 overflow-hidden group">
                        <img
                          src={afterPhotoUrl}
                          alt="Remediated Condition After"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />

                        {/* Top-left Zoom Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEnlargedPhoto({ url: afterPhotoUrl, title: "Remediated Condition (After)" })
                          }}
                          className="absolute top-2 left-2 size-7 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm z-10 cursor-pointer"
                          title="Zoom Photo"
                        >
                          <ZoomIn className="size-3.5" />
                        </button>

                        {/* Top-right Quick Remove Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setAfterPhotoUrl(null)
                            setAfterPhotoMeta(null)
                          }}
                          className="absolute top-2 right-2 size-7 rounded-full bg-black/60 hover:bg-rose-600 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-sm z-10 cursor-pointer"
                          title="Remove Photo"
                        >
                          <X className="size-3.5" />
                        </button>

                        {/* Bottom Gradient Overlay on Hover/Touch */}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-2 pt-6 flex items-center justify-between text-white opacity-95">
                          <span className="text-[10px] font-medium truncate max-w-[120px] drop-shadow-sm">
                            {afterPhotoMeta?.name || "remediation_proof.jpg"}
                          </span>
                          <span className="text-[9.5px] font-mono text-white/80 shrink-0">
                            {afterPhotoMeta?.size || "Verified"}
                          </span>
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="p-2 px-2.5 bg-muted/20 border-t border-border/50 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setEnlargedPhoto({ url: afterPhotoUrl, title: "Remediated Condition (After)" })
                          }
                          className="text-[10.5px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="size-3" />
                          <span>Preview</span>
                        </button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => afterFileInputRef.current?.click()}
                          className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2 cursor-pointer"
                        >
                          <RefreshCw className="size-2.5" />
                          <span>Replace</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Clean Minimal Dropzone / Tap Target */
                    <div
                      onClick={() => afterFileInputRef.current?.click()}
                      className="aspect-4/3 flex flex-col items-center justify-center p-3 text-center cursor-pointer hover:bg-muted/30 transition-all group"
                    >
                      <div className="size-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-emerald-500/15 transition-all shadow-2xs">
                        <Wrench className="size-5" />
                      </div>
                      <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                        Snap or Upload Photo
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        Remediation proof
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card 4: Hazard Narrative & Action Plan */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                4
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Hazard Narrative & Details
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    {hazardCategory === "Other / Unsure" ? "Describe the hazard" : "Observation Description"}{" "}
                    <span className="text-rose-500">*</span>:
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {description.length}/600
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={handleVoiceDesc}
                      className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
                    >
                      <Mic className="size-3" />
                      <span>Voice Note</span>
                    </Button>
                  </div>
                </div>
                {(() => {
                  const descInlineErr = description.trim()
                    ? validateDescriptiveText(
                        description,
                        language === "es" ? "la descripción" : "Observation Description",
                        language === "es" ? "es" : "en",
                        10,
                        false
                      )
                    : null
                  return (
                    <>
                      <Textarea
                        value={description}
                        maxLength={600}
                        aria-invalid={Boolean(descInlineErr)}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={
                          hazardCategory === "Other / Unsure"
                            ? (language === "es" ? "Describe el riesgo, dónde ocurrió y qué observaste..." : "Describe the hazard, where it occurred, and what was observed...")
                            : (language === "es" ? "Escribe aquí o adjunta una nota de voz..." : "Describe what occurred, exact location/gate, or attach a voice note...")
                        }
                        className={`text-xs font-medium rounded-2xl min-h-[72px] resize-none leading-relaxed ${
                          descInlineErr ? "border-destructive focus-visible:ring-destructive/30" : "border-border/80"
                        }`}
                        rows={2.5}
                      />
                      {descInlineErr && (
                        <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                          {descInlineErr}
                        </p>
                      )}
                    </>
                  )
                })()}
                {descAudioUri && (
                  <div className="mt-2">
                    <VoiceAudioPlayer
                      audioUri={descAudioUri}
                      duration={descAudioDuration}
                      label={language === "es" ? "Nota de Voz (Observación)" : "Observation Voice Note"}
                      onRemove={() => {
                        setDescAudioUri("")
                        setDescAudioDuration(undefined)
                      }}
                    />
                  </div>
                )}
              </div>

              {resolvedInField ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Corrective Action Taken On Site:
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {correctiveAction.length}/600
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={handleVoiceAction}
                        className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
                      >
                        <Mic className="size-3" />
                        <span>Voice Note</span>
                      </Button>
                    </div>
                  </div>
                  {(() => {
                    const actionInlineErr = correctiveAction.trim()
                      ? validateDescriptiveText(
                          correctiveAction,
                          language === "es" ? "la acción correctiva" : "Corrective Action",
                          language === "es" ? "es" : "en",
                          8,
                          false
                        )
                      : null
                    return (
                      <>
                        <Textarea
                          value={correctiveAction}
                          maxLength={600}
                          aria-invalid={Boolean(actionInlineErr)}
                          onChange={(e) => setCorrectiveAction(e.target.value)}
                          placeholder={language === "es" ? "Escribe aquí o adjunta una nota de voz..." : "Describe how the hazard was repaired or attach a voice note..."}
                          className={`text-xs font-medium rounded-2xl min-h-[72px] resize-none leading-relaxed ${
                            actionInlineErr ? "border-destructive focus-visible:ring-destructive/30" : "border-border/80"
                          }`}
                          rows={2.5}
                        />
                        {actionInlineErr && (
                          <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                            {actionInlineErr}
                          </p>
                        )}
                      </>
                    )
                  })()}
                  {actionAudioUri && (
                    <div className="mt-2">
                      <VoiceAudioPlayer
                        audioUri={actionAudioUri}
                        duration={actionAudioDuration}
                        label={language === "es" ? "Nota de Voz (Acción Correctiva)" : "Corrective Action Voice Note"}
                        onRemove={() => {
                          setActionAudioUri("")
                          setActionAudioDuration(undefined)
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <ShieldAlert className="size-4" />
                    <span>Management Work Order Needed</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    This report will be flagged as <strong className="text-rose-600">Action Required</strong> in the Boss & Admin consoles for contractor follow-up.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="space-y-2.5 pt-1">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || (!description.trim() && !descAudioUri)}
              className="w-full h-12 text-xs font-black bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
            >
              <Send className="size-4" />
              <span>
                {isSubmitting
                  ? "Transmitting..."
                  : resolvedInField
                  ? "Submit Near-Miss Report"
                  : "Escalate Hazard to Boss & Management"}
              </span>
            </Button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: BOSS LIVE MONITOR (Review, Assign Sub, Closeout)   */}
      {/* ========================================================= */}
      {activeTab === "monitor" && (
        <div className="space-y-3.5">
          {/* Sub-filter tabs */}
          <div className="flex items-center justify-between gap-1 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs">
            <button
              onClick={() => setMonitorFilter("all")}
              className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all cursor-pointer ${
                monitorFilter === "all" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              All ({allNearMisses.length})
            </button>
            <button
              onClick={() => setMonitorFilter("needs_action")}
              className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all cursor-pointer ${
                monitorFilter === "needs_action" ? "bg-rose-500 text-white shadow-xs" : "text-muted-foreground"
              }`}
            >
              Action Needed ({allNearMisses.filter((s) => !s.data?.resolvedInField && s.data?.resolutionStatus !== "resolved_by_boss").length})
            </button>
            <button
              onClick={() => setMonitorFilter("resolved")}
              className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all cursor-pointer ${
                monitorFilter === "resolved" ? "bg-emerald-600 text-white shadow-xs" : "text-muted-foreground"
              }`}
            >
              Resolved ({allNearMisses.filter((s) => s.data?.resolvedInField || s.data?.resolutionStatus === "resolved_by_boss").length})
            </button>
          </div>

          {/* List of Near Misses */}
          <div className="space-y-3">
            {filteredMonitorList.map((item) => {
              const isResolved = item.data?.resolvedInField || item.data?.resolutionStatus === "resolved_by_boss" || item.data?.resolutionStatus === "closed_by_admin"
              const isGoodCatch = Boolean(item.data?.goodCatchAwarded)

              return (
                <div
                  key={item.id}
                  className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3 hover:border-primary/40 transition-colors"
                >
                  {/* Card Header with Badges & Jobsite Location */}
                  <div className="space-y-1.5 pb-2 border-b border-border/40">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[10px] font-bold text-muted-foreground bg-muted/80 px-1.5 py-0.5 rounded shrink-0">
                          #{item.id.replace("sub-", "").slice(0, 8)}
                        </span>
                        <span className="text-muted-foreground/60 shrink-0">•</span>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground truncate">
                          <Building className="size-3 text-primary shrink-0" />
                          <span className="truncate">{item.jobSiteName || activeJob?.name || "Jobsite"}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Badge
                          variant="outline"
                          className={`text-[9px] uppercase font-bold px-1.5 py-0 h-4.5 ${
                            item.data?.severity === "critical"
                              ? "bg-rose-500/15 text-rose-700 border-rose-500/30"
                              : item.data?.severity === "high"
                              ? "bg-orange-500/15 text-orange-700 border-orange-500/30"
                              : "bg-amber-500/15 text-amber-700 border-amber-500/30"
                          }`}
                        >
                          {item.data?.severity || "Med"}
                        </Badge>
                        <Badge
                          className={`text-[9px] font-bold px-1.5 py-0 h-4.5 ${
                            item.data?.resolutionStatus === "closed_by_admin"
                              ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30"
                              : item.data?.resolutionStatus === "resolved_by_boss"
                              ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30"
                              : isResolved
                              ? "bg-emerald-500/15 text-emerald-800 border-emerald-500/30"
                              : "bg-rose-500 text-white"
                          }`}
                        >
                          {item.data?.resolutionStatus === "closed_by_admin"
                            ? "Admin Closed ✓"
                            : item.data?.resolutionStatus === "resolved_by_boss"
                            ? "Boss Remediated"
                            : isResolved
                            ? "Field Resolved"
                            : "Action Needed"}
                        </Badge>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-foreground leading-snug">
                      {item.data?.category || item.title}
                    </h4>
                  </div>

                  <p className="text-xs text-foreground/90 leading-relaxed bg-muted/40 p-2.5 rounded-xl border border-border/50">
                    {item.data?.description || item.title}
                  </p>
                  {item.data?.descriptionAudioUri && (
                    <VoiceAudioPlayer
                      audioUri={item.data.descriptionAudioUri}
                      duration={item.data.descriptionAudioDuration}
                      label={language === "es" ? "Nota de Voz (Observación)" : "Observation Voice Note"}
                    />
                  )}
                  {item.data?.correctiveActionAudioUri && (
                    <VoiceAudioPlayer
                      audioUri={item.data.correctiveActionAudioUri}
                      duration={item.data.correctiveActionAudioDuration}
                      label={language === "es" ? "Nota de Voz (Acción Correctiva)" : "Corrective Action Voice Note"}
                    />
                  )}

                  {/* Super Admin Closeout & Certification Banner */}
                  {item.data?.resolutionStatus === "closed_by_admin" && (
                    <div className="text-[11px] bg-purple-500/10 p-2.5 rounded-xl border border-purple-500/25 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                          <ShieldCheck className="size-3.5" />
                          <span>Super Admin OSHA 300 Closeout Certified</span>
                        </span>
                        <span className="text-[9.5px] font-semibold text-purple-700 bg-purple-500/15 px-1.5 py-0.5 rounded">
                          Closed
                        </span>
                      </div>
                      <p className="text-foreground leading-relaxed font-medium">
                        {item.data?.adminNotes || "Proactive hazard remediation verified by Super Admin. Certified zero recordable injury."}
                      </p>
                      {item.data?.adminClosedAt && (
                        <span className="text-[9.5px] text-muted-foreground block font-mono">
                          Certified: {new Date(item.data.adminClosedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Remediation Notes */}
                  {item.data?.correctiveAction && (
                    <div className="text-[11px] text-muted-foreground space-y-0.5">
                      <span className="font-bold text-foreground">Field Action: </span>
                      <span>{item.data.correctiveAction}</span>
                    </div>
                  )}

                  {item.data?.bossNotes && (
                    <div className="text-[11px] bg-primary/5 p-2 rounded-xl border border-primary/20 space-y-0.5">
                      <span className="font-bold text-primary">Boss Remediation Directive: </span>
                      <span className="text-foreground">{item.data.bossNotes}</span>
                    </div>
                  )}

                  {/* Photo Evidence Action Badges */}
                  {(item.data?.beforePhotoUrl || item.data?.afterPhotoUrl) && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      {item.data?.beforePhotoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setEnlargedPhoto({
                              url: item.data.beforePhotoUrl,
                              title: `Hazard Before - #${item.id.replace("sub-", "").slice(0, 6)}`,
                            })
                          }
                          className="flex items-center gap-1.5 p-1 px-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-[10px] font-bold hover:bg-rose-500/20 transition-colors cursor-pointer"
                        >
                          <Camera className="size-3" />
                          <span>View Before Photo</span>
                        </button>
                      )}
                      {item.data?.afterPhotoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setEnlargedPhoto({
                              url: item.data.afterPhotoUrl,
                              title: `Remediated After - #${item.id.replace("sub-", "").slice(0, 6)}`,
                            })
                          }
                          className="flex items-center gap-1.5 p-1 px-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/20 transition-colors cursor-pointer"
                        >
                          <Wrench className="size-3" />
                          <span>View After Photo</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Actions Toolbar */}
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                      <User className="size-3.5 text-primary" />
                      <span>{item.foremanName || "Foreman"}</span>
                      {isGoodCatch && (
                        <Badge className="bg-amber-500/20 text-amber-800 border-amber-500/30 text-[9px] gap-1 px-1.5">
                          <Award className="size-2.5 text-amber-600" />
                          +50 Pts
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isGoodCatch && (
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => handleAwardGoodCatch(item)}
                          className="h-7 text-[10.5px] font-bold text-amber-700 hover:bg-amber-500/10 gap-1 rounded-xl"
                        >
                          <Award className="size-3 text-amber-600" />
                          Good Catch
                        </Button>
                      )}

                      {!isResolved && (
                        <Button
                          size="xs"
                          onClick={() => {
                            setSelectedNearMiss(item)
                            setBossNotes(item.data?.bossNotes || "")
                            setAssignedSubcontractor(item.data?.assignedSubcontractor || "")
                          }}
                          className="h-7 text-[10.5px] font-bold bg-primary text-white hover:bg-primary/90 rounded-xl"
                        >
                          Review & Remediate
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}

            {filteredMonitorList.length === 0 && (
              <div className="py-12 text-center text-xs text-muted-foreground rounded-3xl border border-dashed border-border/80 p-6 space-y-2">
                <CheckCircle2 className="size-8 mx-auto text-emerald-600 opacity-60" />
                <p className="font-bold text-foreground">No near-miss hazards match this filter.</p>
                <p className="text-[11px]">All active jobsite hazards are fully resolved or verified.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: FOREMAN SUBMITTED HISTORY                          */}
      {/* ========================================================= */}
      {activeTab === "my_reports" && (
        <div className="space-y-3">
          {myNearMisses.map((item) => {
            const isResolved = item.data?.resolvedInField || item.data?.resolutionStatus === "resolved_by_boss" || item.data?.resolutionStatus === "closed_by_admin"
            const isGoodCatch = Boolean(item.data?.goodCatchAwarded)

            return (
              <div
                key={item.id}
                className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-2.5"
              >
                {/* Card Header with Badges */}
                <div className="space-y-1.5 pb-2 border-b border-border/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground bg-muted/80 px-1.5 py-0.5 rounded">
                      {item.timestamp || "Today"}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      {isGoodCatch && (
                        <Badge className="bg-amber-500/20 text-amber-800 border-amber-500/30 text-[9px] gap-1 px-1.5 py-0 h-4.5">
                          <Award className="size-2.5 text-amber-600" />
                          Good Catch (+50)
                        </Badge>
                      )}
                      <Badge
                        className={`text-[9px] font-bold px-1.5 py-0 h-4.5 ${
                          item.data?.resolutionStatus === "closed_by_admin"
                            ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30"
                            : isResolved
                            ? "bg-emerald-500/15 text-emerald-800 border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-800 border-rose-500/30"
                        }`}
                      >
                        {item.data?.resolutionStatus === "closed_by_admin"
                          ? "Admin Certified ✓"
                          : isResolved
                          ? "Remediated"
                          : "Under Review"}
                      </Badge>
                    </div>
                  </div>

                  <h4 className="text-xs font-bold text-foreground leading-snug">
                    {item.data?.category || item.title}
                  </h4>
                </div>

                <p className="text-xs text-foreground/80 leading-relaxed bg-muted/30 p-2 rounded-xl">
                  {item.data?.description}
                </p>
                {item.data?.descriptionAudioUri && (
                  <VoiceAudioPlayer
                    audioUri={item.data.descriptionAudioUri}
                    duration={item.data.descriptionAudioDuration}
                    label={language === "es" ? "Nota de Voz (Observación)" : "Observation Voice Note"}
                  />
                )}

                {/* Super Admin Closeout & Certification Banner */}
                {item.data?.resolutionStatus === "closed_by_admin" && (
                  <div className="text-[11px] bg-purple-500/10 p-2.5 rounded-xl border border-purple-500/25 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                        <ShieldCheck className="size-3.5" />
                        <span>Certified Closed by Super Admin</span>
                      </span>
                      <span className="text-[9.5px] font-semibold text-purple-700 bg-purple-500/15 px-1.5 py-0.5 rounded">
                        OSHA Non-Recordable
                      </span>
                    </div>
                    {item.data?.adminNotes && (
                      <p className="text-foreground leading-relaxed font-medium">
                        {item.data.adminNotes}
                      </p>
                    )}
                  </div>
                )}

                {/* Photo Evidence in Foreman Report History */}
                {(item.data?.beforePhotoUrl || item.data?.afterPhotoUrl) && (
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {item.data?.beforePhotoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEnlargedPhoto({
                            url: item.data.beforePhotoUrl,
                            title: `Hazard Before - #${item.id.replace("sub-", "").slice(0, 6)}`,
                          })
                        }
                        className="flex items-center gap-1.5 p-1 px-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-[10px] font-bold hover:bg-rose-500/20 transition-colors cursor-pointer"
                      >
                        <Camera className="size-3" />
                        <span>View Before Photo</span>
                      </button>
                    )}
                    {item.data?.afterPhotoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEnlargedPhoto({
                            url: item.data.afterPhotoUrl,
                            title: `Remediated After - #${item.id.replace("sub-", "").slice(0, 6)}`,
                          })
                        }
                        className="flex items-center gap-1.5 p-1 px-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/20 transition-colors cursor-pointer"
                      >
                        <Wrench className="size-3" />
                        <span>View After Photo</span>
                      </button>
                    )}
                  </div>
                )}

                {item.data?.bossNotes && (
                  <div className="text-[11px] bg-primary/5 p-2 rounded-xl border border-primary/20">
                    <span className="font-bold text-primary">Boss Feedback: </span>
                    <span className="text-foreground">{item.data.bossNotes}</span>
                  </div>
                )}
              </div>
            )
          })}

          {myNearMisses.length === 0 && (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-3xl border border-dashed border-border/80 p-6 space-y-1">
              <ShieldCheck className="size-8 mx-auto text-primary opacity-60" />
              <p className="font-bold text-foreground">No reports logged yet.</p>
              <p className="text-[11px]">Use the "Report Hazard" tab when you spot an unsafe jobsite condition.</p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* BOSS REMEDIATION MODAL / DRAWER                           */}
      {/* ========================================================= */}
      {selectedNearMiss && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-card rounded-t-3xl sm:rounded-3xl border border-border p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Wrench className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Boss Remediation Directive</h3>
                  <p className="text-[11px] text-muted-foreground">
                    #{selectedNearMiss.id.replace("sub-", "").slice(0, 10)} • {selectedNearMiss.jobSiteName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedNearMiss(null)}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-semibold text-muted-foreground block mb-0.5">Foreman Hazard Observation:</span>
                <p className="p-2.5 rounded-xl bg-muted/60 text-foreground font-medium leading-relaxed">
                  {selectedNearMiss.data?.description}
                </p>
                {selectedNearMiss.data?.descriptionAudioUri && (
                  <div className="pt-1.5">
                    <VoiceAudioPlayer
                      audioUri={selectedNearMiss.data.descriptionAudioUri}
                      duration={selectedNearMiss.data.descriptionAudioDuration}
                      label={language === "es" ? "Nota de Voz (Observación)" : "Observation Voice Note"}
                    />
                  </div>
                )}
                {selectedNearMiss.data?.correctiveActionAudioUri && (
                  <div className="pt-1.5">
                    <VoiceAudioPlayer
                      audioUri={selectedNearMiss.data.correctiveActionAudioUri}
                      duration={selectedNearMiss.data.correctiveActionAudioDuration}
                      label={language === "es" ? "Nota de Voz (Acción Correctiva)" : "Corrective Action Voice Note"}
                    />
                  </div>
                )}
              </div>

              {/* Photo Evidence in Boss Directive Modal */}
              {(selectedNearMiss.data?.beforePhotoUrl || selectedNearMiss.data?.afterPhotoUrl) && (
                <div>
                  <span className="font-semibold text-muted-foreground block mb-1">
                    Foreman Photographic Evidence:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedNearMiss.data?.beforePhotoUrl && (
                      <div
                        onClick={() =>
                          setEnlargedPhoto({
                            url: selectedNearMiss.data.beforePhotoUrl,
                            title: "Hazard Condition (Before)",
                          })
                        }
                        className="rounded-xl border border-rose-300 dark:border-rose-900/50 p-1.5 bg-rose-500/5 space-y-1 cursor-pointer hover:opacity-90 group transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9.5px] font-bold text-rose-700 dark:text-rose-400">
                            Before (Hazard)
                          </span>
                          <ZoomIn className="size-3 text-rose-600 opacity-60 group-hover:opacity-100" />
                        </div>
                        <div className="h-24 rounded-lg overflow-hidden bg-muted">
                          <img
                            src={selectedNearMiss.data.beforePhotoUrl}
                            alt="Before Hazard"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      </div>
                    )}
                    {selectedNearMiss.data?.afterPhotoUrl && (
                      <div
                        onClick={() =>
                          setEnlargedPhoto({
                            url: selectedNearMiss.data.afterPhotoUrl,
                            title: "Remediated Condition (After)",
                          })
                        }
                        className="rounded-xl border border-emerald-300 dark:border-emerald-900/50 p-1.5 bg-emerald-500/5 space-y-1 cursor-pointer hover:opacity-90 group transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9.5px] font-bold text-emerald-700 dark:text-emerald-400">
                            After (Remediation)
                          </span>
                          <ZoomIn className="size-3 text-emerald-600 opacity-60 group-hover:opacity-100" />
                        </div>
                        <div className="h-24 rounded-lg overflow-hidden bg-muted">
                          <img
                            src={selectedNearMiss.data.afterPhotoUrl}
                            alt="After Remediation"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold text-muted-foreground block mb-1">
                  Assign Corrective Action to Trade / Subcontractor:
                </label>
                <Input
                  value={assignedSubcontractor}
                  maxLength={100}
                  onChange={(e) => setAssignedSubcontractor(e.target.value)}
                  placeholder="e.g. Apex Structural Framing LLC, Titan Concrete Crew"
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-muted-foreground block">
                    Boss Corrective Instructions & Work Order Notes <span className="text-rose-500">*</span>:
                  </label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {bossNotes.length}/500
                  </span>
                </div>
                <Textarea
                  value={bossNotes}
                  maxLength={500}
                  onChange={(e) => setBossNotes(e.target.value)}
                  placeholder="Specify required repair, barricades, replacement parts, or re-training..."
                  className="text-xs rounded-xl min-h-[80px]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedNearMiss(null)}
                className="h-9 text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => handleBossResolve(selectedNearMiss)}
                disabled={isProcessingBossAction || !bossNotes.trim()}
                className="h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-1.5"
              >
                <CheckCircle2 className="size-4" />
                <span>{isProcessingBossAction ? "Saving..." : "Mark Remediated & Close"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Enlargement Modal */}
      {enlargedPhoto && (
        <div
          onClick={() => setEnlargedPhoto(null)}
          className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-card rounded-3xl overflow-hidden border border-border shadow-2xl space-y-3 p-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <span className="text-xs font-bold text-foreground truncate pr-2">
                {enlargedPhoto.title}
              </span>
              <button
                type="button"
                onClick={() => setEnlargedPhoto(null)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-[70vh] rounded-2xl overflow-hidden bg-black/10 flex items-center justify-center">
              <img
                src={enlargedPhoto.url}
                alt={enlargedPhoto.title}
                className="w-full h-auto max-h-[68vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <a
                href={enlargedPhoto.url}
                download="near_miss_evidence.jpg"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-primary hover:underline font-bold flex items-center gap-1"
              >
                <ExternalLink className="size-3" />
                <span>Open in full resolution</span>
              </a>
              <Button
                size="xs"
                variant="outline"
                onClick={() => setEnlargedPhoto(null)}
                className="rounded-xl h-7 text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
