import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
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
} from "lucide-react"

export function NearMissModule() {
  const {
    closeModule,
    activeJob,
    bossEmail,
    openVoiceModal,
    addSubmission,
    language,
    showToast,
  } = useApp()

  const [hazardCategory, setHazardCategory] = React.useState("Fall Hazard / Unprotected Opening")
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false)

  const categories = [
    "Fall Hazard / Unprotected Opening",
    "Housekeeping / Trip & Impalement",
    "Electrical / GFCI / Cord Damage",
    "Struck-by / Heavy Equipment",
    "Chemical / Silica Exposure",
    "Scaffolding / Ladder Defect",
  ]
  const [severity, setSeverity] = React.useState<"low" | "medium" | "high" | "critical">("medium")
  const [description, setDescription] = React.useState("")
  const [correctiveAction, setCorrectiveAction] = React.useState("")
  const [hasBeforePhoto, setHasBeforePhoto] = React.useState(false)
  const [hasAfterPhoto, setHasAfterPhoto] = React.useState(false)
  const [isCapturing, setIsCapturing] = React.useState<"before" | "after" | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSimulateCapture = (type: "before" | "after") => {
    setIsCapturing(type)
    setTimeout(() => {
      if (type === "before") setHasBeforePhoto(true)
      if (type === "after") setHasAfterPhoto(true)
      setIsCapturing(null)
      showToast(
        "Photo Captured",
        `${type === "before" ? "Hazard condition photo" : "Remediated condition photo"} attached and timestamped.`,
        "success"
      )
    }, 600)
  }

  const handleVoiceDesc = () => {
    openVoiceModal("Hazard Observation Narrative", (text) => setDescription(text))
  }

  const handleVoiceAction = () => {
    openVoiceModal("Corrective Action Taken", (text) => setCorrectiveAction(text))
  }

  const handleLoadSample = () => {
    setDescription(
      "Unsecured 3/4-inch plywood cover over 2x2 ft HVAC duct opening was displaced by forklift traffic. Worker almost stepped through."
    )
    setCorrectiveAction(
      "Re-centered plywood cover, screwed into concrete deck, painted fluorescent orange with 'HOLE / HOYO' warning label."
    )
    setHasBeforePhoto(true)
    setHasAfterPhoto(true)
    setSeverity("high")
    showToast("Sample Data Loaded", "Populated example near-miss report for demonstration.", "info")
  }

  const handleSubmit = async () => {
    if (!description.trim()) {
      showToast("Description Required", "Please enter a description of the observed near-miss.", "warning")
      return
    }

    setIsSubmitting(true)
    try {
      await addSubmission({
        moduleType: "near_miss",
        title: `Near-Miss Corrected: ${hazardCategory} (${activeJob.name})`,
        data: {
          category: hazardCategory,
          severity,
          description: description.trim(),
          correctiveAction: correctiveAction.trim(),
          hasBeforePhoto,
          hasAfterPhoto,
          resolvedInField: true,
        },
        recipients: [bossEmail, "safety@titanconcrete-ca.com"].filter(Boolean),
      })
      showToast(
        "Near-Miss Logged & Remediation Synced",
        "Proactive hazard mitigation recorded and counted toward jobsite safety score.",
        "success"
      )
      closeModule()
    } catch (err: any) {
      console.error("[NearMissModule] Submit error:", err)
      showToast("Submission Error", err?.message || "Failed to log near-miss report.", "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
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

        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={handleLoadSample}
          className="text-[11px] font-bold h-7 rounded-xl border-primary/30 text-primary hover:bg-primary/5"
        >
          Load Example
        </Button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <AlertTriangle className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Reportar Casi-Accidente (Near-Miss)" : "Near-Miss Incident Report"}
              </h2>
              <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[9.5px] font-bold shrink-0">
                Proactive Safety
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Documente peligros observados y acciones correctivas inmediatas para prevenir accidentes futuros."
                : "Log close-calls and immediate corrective actions to prevent future jobsite accidents."}
            </p>
          </div>
        </div>
      </div>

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
              <span>{hazardCategory}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>

            {isDropdownOpen && (
              <div className="absolute top-full left-0 right-0 z-30 mt-1 rounded-2xl border border-border bg-card p-1 shadow-lg space-y-0.5">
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

      {/* Card 2: Photographic Evidence (Before & After) */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            2
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Photographic Evidence (Before & After)
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Before Hazard Card */}
          <div
            onClick={() => handleSimulateCapture("before")}
            className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-3 space-y-2 text-center cursor-pointer hover:bg-rose-500/10 transition-all active:scale-[0.98] shadow-2xs group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                Hazard (Before)
              </span>
              <Badge className="bg-rose-500/15 text-rose-800 border-rose-500/30 text-[9px] font-bold px-1.5 py-0">
                {isCapturing === "before" ? "Snapping..." : hasBeforePhoto ? "Captured" : "Empty"}
              </Badge>
            </div>

            <div className="h-24 rounded-xl bg-card border border-rose-200/80 dark:border-rose-900/40 flex flex-col items-center justify-center p-2 text-foreground relative overflow-hidden shadow-2xs">
              <div className="size-8 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-600 mb-1.5 group-hover:scale-110 transition-transform">
                <Camera className="size-4" />
              </div>
              <span className="text-[10px] font-bold text-rose-900 dark:text-rose-300 leading-tight">
                {hasBeforePhoto ? "Hazard Photo Attached" : "Tap to Snap Photo"}
              </span>
              <span className="text-[9px] text-muted-foreground font-mono mt-0.5">
                {hasBeforePhoto ? "GPS Tagged & Timestamped" : "Optional evidence"}
              </span>
            </div>
            <p className="text-[9px] text-rose-600 font-bold">
              {hasBeforePhoto ? "Tap to Replace Photo" : "Add Before Photo"}
            </p>
          </div>

          {/* After Remediation Card */}
          <div
            onClick={() => handleSimulateCapture("after")}
            className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2 text-center cursor-pointer hover:bg-emerald-500/10 transition-all active:scale-[0.98] shadow-2xs group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                Fixed (After)
              </span>
              <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[9px] font-bold px-1.5 py-0">
                {isCapturing === "after" ? "Snapping..." : hasAfterPhoto ? "Corrected" : "Empty"}
              </Badge>
            </div>

            <div className="h-24 rounded-xl bg-card border border-emerald-200/80 dark:border-emerald-900/40 flex flex-col items-center justify-center p-2 text-foreground relative overflow-hidden shadow-2xs">
              <div className="size-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-600 mb-1.5 group-hover:scale-110 transition-transform">
                <Wrench className="size-4" />
              </div>
              <span className="text-[10px] font-bold text-emerald-900 dark:text-emerald-300 leading-tight">
                {hasAfterPhoto ? "Remediation Attached" : "Tap to Snap Photo"}
              </span>
              <span className="text-[9px] text-muted-foreground font-mono mt-0.5">
                {hasAfterPhoto ? "Verified Corrective Action" : "Optional verification"}
              </span>
            </div>
            <p className="text-[9px] text-emerald-700 font-bold">
              {hasAfterPhoto ? "Tap to Replace Photo" : "Add After Photo"}
            </p>
          </div>
        </div>
      </div>

      {/* Card 3: Hazard Narrative & Corrective Action */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            3
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Hazard Narrative & Corrective Action
          </h3>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Hazard Observation Description <span className="text-rose-500">*</span>:
              </label>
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
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what occurred, where, and what unsafe condition was observed..."
              className="text-xs font-medium rounded-2xl border-border/80 min-h-[72px] resize-none leading-relaxed"
              rows={2.5}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Corrective Action Taken On Site:
              </label>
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
            <Textarea
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
              placeholder="Describe how the hazard was repaired or eliminated to protect the crew..."
              className="text-xs font-medium rounded-2xl border-border/80 min-h-[72px] resize-none leading-relaxed"
              rows={2.5}
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || !description.trim()}
          className="w-full h-12 text-xs font-black bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
        >
          <Send className="size-4" />
          <span>{isSubmitting ? "Transmitting Log..." : "Submit Near-Miss & Alert Safety Team"}</span>
        </Button>
      </div>
    </div>
  )
}
