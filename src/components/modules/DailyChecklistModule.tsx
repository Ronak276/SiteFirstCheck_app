import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { MOCK_DAILY_CHECKLIST_ITEMS } from "@/data/mockData"
import type { ChecklistItem } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Camera,
  AlertTriangle,
  Mic,
  Send,
  Save,
  Check,
  FileCheck,
  Image as ImageIcon,
  Database,
  RotateCcw,
  Sparkles,
} from "lucide-react"

export function DailyChecklistModule() {
  const [searchParams] = useSearchParams()
  const {
    closeModule,
    activeJob,
    openVoiceModal,
    addSubmission,
    language,
    t,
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

  // Initialize checklist items cleanly from mock data
  const [items, setItems] = React.useState<ChecklistItem[]>(() => {
    // If query param requests resume draft or draft exists
    if (searchParams.get("resumeDraft") === "true") {
      try {
        const raw = localStorage.getItem("service_safety_draft_daily_checklist")
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed.data?.items) return parsed.data.items
        }
      } catch {}
    }
    return MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
      ...item,
      status: "unanswered",
      notes: undefined,
      photoUri: undefined,
    }))
  })

  const [activePage, setActivePage] = React.useState<1 | 2>(1)
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [inspectingArea, setInspectingArea] = React.useState("")

  // Auto-resume draft if query requested
  React.useEffect(() => {
    if (searchParams.get("resumeDraft") === "true" && savedDraft) {
      handleRecoverDraft()
    }
  }, [searchParams])

  // Page 1 contains items 0 to 9; Page 2 contains items 10 to 19
  const page1Items = items.slice(0, 10)
  const page2Items = items.slice(10, 20)
  const currentItems = activePage === 1 ? page1Items : page2Items

  const passedCount = items.filter((i) => i.status === "pass").length
  const failedCount = items.filter((i) => i.status === "fail").length
  const naCount = items.filter((i) => i.status === "na").length
  const unansweredCount = items.filter((i) => i.status === "unanswered").length
  const page1Answered = page1Items.filter((i) => i.status !== "unanswered").length
  const page2Answered = page2Items.filter((i) => i.status !== "unanswered").length

  const handleStatusChange = (id: string, status: "pass" | "fail" | "na") => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    )
  }

  const handleNotesChange = (id: string, notes: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    )
  }

  const handleSimulatePhotoUpload = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              photoUri: "https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?auto=format&fit=crop&w=400&q=80",
            }
          : item
      )
    )
    showToast("Photo Attached", "Captured hazard photo attached to deficiency report", "success")
  }

  const handleVoiceNote = (id: string) => {
    openVoiceModal("Inspection Note", (transcript) => {
      handleNotesChange(id, transcript)
    })
  }

  const handleRecoverDraft = () => {
    if (!savedDraft) return
    const draftData = savedDraft.data || {}
    if (draftData.items && draftData.items.length) {
      setItems(draftData.items)
    }
    if (draftData.inspectingArea) {
      setInspectingArea(draftData.inspectingArea)
    }
    if (savedDraft.signatureUri) {
      setSignatureData(savedDraft.signatureUri)
    }
    setDraftRecovered(true)
    showToast(
      "Draft Recovered",
      `Restored inspection draft with ${draftData.failedCount || 0} flagged items.`,
      "success"
    )
  }

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem("service_safety_draft_daily_checklist")
    } catch {}
    setSavedDraft(null)
    setItems(
      MOCK_DAILY_CHECKLIST_ITEMS.map((item) => ({
        ...item,
        status: "unanswered",
        notes: undefined,
        photoUri: undefined,
      }))
    )
    showToast("Draft Discarded", "Reset inspection to clean state.", "info")
  }

  const handlePassAllRemaining = () => {
    setItems((prev) =>
      prev.map((item) => (item.status === "unanswered" ? { ...item, status: "pass" } : item))
    )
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
        title: `Daily Safety Inspection Checklist (2-Page Verified) - ${activeJob.name}`,
        data: {
          inspectingArea: inspectingArea || "Main Structural Pour & Staging Zone",
          trade: activeJob.trade,
          passedCount,
          failedCount,
          naCount,
          totalItems: items.length,
          items,
          failedItems: items.filter((i) => i.status === "fail"),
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
              2-Page Digital Inspection • {activeJob.trade || "General Construction"}
            </p>
          </div>
          <Badge className="bg-primary/15 text-primary border border-primary/30 text-[9.5px] font-bold">
            OSHA 1926
          </Badge>
        </div>
      </div>

      {/* DRAFT RECOVERY ALERT BANNER (EXHIBIT A4 COMPLIANCE) */}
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
            onChange={(e) => setInspectingArea(e.target.value)}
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

      {/* 2-Page Segmented Tab Selector - Sleek Native Segmented Control */}
      <div className="grid grid-cols-2 p-1 bg-muted/60 rounded-xl border border-border/70 text-xs">
        <button
          type="button"
          onClick={() => setActivePage(1)}
          className={`py-2 px-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activePage === 1
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <span
            className={`size-4.5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
              activePage === 1
                ? "bg-primary text-primary-foreground"
                : "bg-muted-foreground/20 text-muted-foreground"
            }`}
          >
            1
          </span>
          <span className="truncate">
            {language === "es" ? "EPP y Herramientas" : "PPE & Tools"}
          </span>
          <span className="text-[10px] font-mono text-muted-foreground font-normal shrink-0">
            {page1Answered}/10
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage(2)}
          className={`py-2 px-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activePage === 2
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground font-medium"
          }`}
        >
          <span
            className={`size-4.5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
              activePage === 2
                ? "bg-primary text-primary-foreground"
                : "bg-muted-foreground/20 text-muted-foreground"
            }`}
          >
            2
          </span>
          <span className="truncate">
            {language === "es" ? "Caídas y Andamios" : "Falls & Rigging"}
          </span>
          <span className="text-[10px] font-mono text-muted-foreground font-normal shrink-0">
            {page2Answered}/10
          </span>
        </button>
      </div>

      {/* Checklist Items for Current Page */}
      <div className="space-y-3">
        {currentItems.map((item, idx) => {
          const itemNumber = activePage === 1 ? idx + 1 : idx + 11
          const label = language === "es" ? item.labelEs : item.labelEn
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
                  <p className="text-xs font-semibold text-foreground leading-snug">
                    {label}
                  </p>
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

                  {/* Photo Upload Simulation */}
                  <div className="flex items-center justify-between">
                    {item.photoUri ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-600 font-medium">
                        <ImageIcon className="size-4" />
                        <span>Hazard Photo Attached</span>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handleSimulatePhotoUpload(item.id)}
                        className="text-xs gap-1.5 bg-background border-rose-300 dark:border-rose-800 rounded-xl"
                      >
                        <Camera className="size-3.5 text-rose-600" />
                        Snap / Attach Photo
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Page Switcher Navigation */}
      <div className="flex items-center justify-between pt-2">
        {activePage === 1 ? (
          <Button
            type="button"
            onClick={() => setActivePage(2)}
            className="w-full text-xs font-bold gap-1 rounded-2xl h-11"
          >
            Continue to Page 2 (Items 11-20) & Sign-Off &rarr;
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => setActivePage(1)}
            className="text-xs gap-1 rounded-2xl h-10"
          >
            &larr; Back to Page 1
          </Button>
        )}
      </div>

      {/* Digital Signature & Submission on Page 2 */}
      {activePage === 2 && (
        <div className="space-y-4 pt-2 animate-in fade-in duration-200">
          <Card className="rounded-3xl border-border/80 shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Foreman Inspection Verification
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    I certify that this 2-page safety audit was conducted in the field today.
                  </p>
                </div>
                <Badge variant="outline" className="text-[9.5px] font-bold">OSHA Attestation</Badge>
              </div>

              <SignaturePad onSave={setSignatureData} />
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
    </div>
  )
}
