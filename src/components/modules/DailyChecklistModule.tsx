import * as React from "react"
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
} from "lucide-react"

export function DailyChecklistModule() {
  const {
    closeModule,
    activeJob,
    openVoiceModal,
    addSubmission,
    language,
    t,
    bossEmail,
  } = useApp()

  const [items, setItems] = React.useState<ChecklistItem[]>(MOCK_DAILY_CHECKLIST_ITEMS)
  const [activePage, setActivePage] = React.useState<1 | 2>(1)
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [inspectingArea, setInspectingArea] = React.useState("Level 3 East Pour Area & Shoring Core")

  // Page 1 contains items 0 to 9; Page 2 contains items 10 to 19
  const page1Items = items.slice(0, 10)
  const page2Items = items.slice(10, 20)
  const currentItems = activePage === 1 ? page1Items : page2Items

  const passedCount = items.filter((i) => i.status === "pass").length
  const failedCount = items.filter((i) => i.status === "fail").length
  const naCount = items.filter((i) => i.status === "na").length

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
  }

  const handleVoiceNote = (id: string) => {
    openVoiceModal("Inspection Note", (transcript) => {
      handleNotesChange(id, transcript)
    })
  }

  const handleSaveDraft = async () => {
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Draft: Daily Job Safety Checklist (Page ${activePage})`,
        data: {
          inspectingArea,
          passedCount,
          failedCount,
          items,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      true
    )
    setIsSubmitting(false)
    closeModule()
  }

  const handleCompleteAndSend = async () => {
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Daily Safety Inspection Checklist (2-Page Verified) - ${activeJob.name}`,
        data: {
          inspectingArea,
          trade: activeJob.trade,
          passedCount,
          failedCount,
          naCount,
          totalItems: items.length,
          failedItems: items.filter((i) => i.status === "fail"),
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )
    setIsSubmitting(false)
    closeModule()
  }

  return (
    <div className="flex flex-col min-h-full bg-background animate-in fade-in duration-200">
      {/* Top Action Bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          {language === "es" ? "Volver" : "Back"}
        </button>

        <div className="text-center">
          <h2 className="text-sm font-bold text-foreground">
            {language === "es" ? "Checklist Diario de Seguridad" : "Daily Site Safety Checklist"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            2-Page Digital Inspection | {activeJob.trade}
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 2/14
        </Badge>
      </div>

      {/* Main Form Content */}
      <div className="p-4 space-y-4 flex-1 pb-20">
        {/* Job Context & Area Header */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-primary tracking-wider">
                {t.activeJob}
              </span>
              <h3 className="text-sm font-bold text-foreground">{activeJob.name}</h3>
            </div>
            <InvisibleAIPill label="Trade Checklist Auto-Loaded" confidence="99%" />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              Jobsite Specific Inspection Area:
            </label>
            <Input
              value={inspectingArea}
              onChange={(e) => setInspectingArea(e.target.value)}
              className="text-xs h-9"
              placeholder="e.g. Deck Level 4, Foundation Trenches, West Gate"
            />
          </div>

          {/* Stats Bar */}
          <div className="flex items-center justify-around bg-muted/40 p-2 rounded-xl border border-border/50 text-xs">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="size-3.5" />
              {passedCount} Passed
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
              <XCircle className="size-3.5" />
              {failedCount} Deficiencies
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <MinusCircle className="size-3.5" />
              {naCount} N/A
            </span>
          </div>
        </div>

        {/* 2-Page Segmented Tab Selector */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActivePage(1)}
            className={`flex-1 py-2 rounded-xl text-center transition-all flex items-center justify-center gap-1.5 ${
              activePage === 1
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="size-5 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center font-bold">
              1
            </span>
            <span>Page 1: PPE, Housekeeping & Tools</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePage(2)}
            className={`flex-1 py-2 rounded-xl text-center transition-all flex items-center justify-center gap-1.5 ${
              activePage === 2
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="size-5 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center font-bold">
              2
            </span>
            <span>Page 2: Falls, Scaffolds & Rigging</span>
          </button>
        </div>

        {/* Checklist Items for Current Page */}
        <div className="space-y-3">
          {currentItems.map((item, idx) => {
            const itemNumber = activePage === 1 ? idx + 1 : idx + 11
            const label = language === "es" ? item.labelEs : item.labelEn
            const isFailed = item.status === "fail"

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 transition-all space-y-3 ${
                  isFailed
                    ? "border-rose-500/50 bg-rose-500/5 shadow-xs"
                    : item.status === "pass"
                    ? "border-border/80 bg-card hover:border-border"
                    : "border-border/60 bg-muted/20"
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
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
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
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      item.status === "fail"
                        ? "bg-rose-600 text-white shadow-xs animate-in zoom-in-95"
                        : "bg-muted/40 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <XCircle className="size-3.5" />
                    Deficiency
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStatusChange(item.id, "na")}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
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
                      className="text-xs bg-background/90"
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
                          className="text-xs gap-1.5 bg-background border-rose-300 dark:border-rose-800"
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
              className="w-full text-xs font-bold gap-1"
            >
              Continue to Page 2 (Items 11-20) & Sign-Off &rarr;
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setActivePage(1)}
              className="text-xs gap-1"
            >
              &larr; Back to Page 1
            </Button>
          )}
        </div>

        {/* Digital Signature & Submission on Page 2 */}
        {activePage === 2 && (
          <div className="space-y-4 pt-2 animate-in fade-in duration-200">
            <Card>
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
                  <InvisibleAIPill label="Timestamp Certified" confidence="100%" />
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
                className="flex-1 text-xs gap-1.5"
              >
                <Save className="size-3.5" />
                {t.saveDraft}
              </Button>
              <Button
                type="button"
                onClick={handleCompleteAndSend}
                disabled={isSubmitting}
                className="flex-1 text-xs gap-1.5 font-bold shadow-md"
              >
                <Send className="size-3.5" />
                {t.submitNow}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
