import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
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
  const [severity, setSeverity] = React.useState<"low" | "medium" | "high" | "critical">("high")
  const [description, setDescription] = React.useState(
    "Unsecured 3/4-inch plywood cover over 2x2 ft HVAC duct opening was displaced by forklift traffic. Worker almost stepped through."
  )
  const [correctiveAction, setCorrectiveAction] = React.useState(
    "Re-centered plywood cover, screwed into concrete deck, painted fluorescent orange with 'HOLE / HOYO' warning label."
  )
  const [hasBeforePhoto, setHasBeforePhoto] = React.useState(true)
  const [hasAfterPhoto, setHasAfterPhoto] = React.useState(true)
  const [isCapturing, setIsCapturing] = React.useState<"before" | "after" | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSimulateCapture = (type: "before" | "after") => {
    setIsCapturing(type)
    setTimeout(() => {
      if (type === "before") setHasBeforePhoto(true)
      if (type === "after") setHasAfterPhoto(true)
      setIsCapturing(null)
      showToast("Evidence Photo Attached", `${type === "before" ? "Hazard before" : "Remediated"} photo timestamped & saved.`, "success")
    }, 600)
  }

  const handleVoiceDesc = () => {
    openVoiceModal("Hazard Observation Narrative", (text) => setDescription(text))
  }

  const handleVoiceAction = () => {
    openVoiceModal("Corrective Action Taken", (text) => setCorrectiveAction(text))
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "near_miss",
      title: `Near-Miss Corrected: ${hazardCategory} (${activeJob.name})`,
      data: {
        category: hazardCategory,
        severity,
        description,
        correctiveAction,
        hasBeforePhoto,
        hasAfterPhoto,
        resolvedInField: true,
      },
      recipients: [bossEmail, "safety@titanconcrete-ca.com"],
    })
    setIsSubmitting(false)
    closeModule()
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
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Reporte de Cuasi-Accidente" : "Near-Miss / Hazard Report"}
              </h2>
              <InvisibleAIPill label="AI Vision" confidence="96%" />
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Capture, corrija y documente incidentes casi ocurridos antes de que se conviertan en lesiones reales."
                : "Capture, correct, and broadcast near-miss hazard logs before accidents happen on deck."}
            </p>
          </div>
        </div>
      </div>

      {/* AI Vision Hazard Suggestion Card */}
      <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-card p-3.5 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Sparkles className="size-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground leading-tight truncate">
              AI Vision Suggestion
            </p>
            <p className="text-[10.5px] text-muted-foreground truncate">
              Classified from site photo
            </p>
          </div>
        </div>
        <InvisibleAIPill label="Fall Hazard" confidence="96%" />
      </div>

      {/* Card 1: Hazard Classification & Severity */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            1
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Hazard Classification & Severity
          </h3>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Hazard Category:
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full h-11 rounded-2xl border border-border/80 bg-background px-3.5 text-xs font-semibold text-foreground flex items-center justify-between shadow-2xs cursor-pointer hover:border-primary/50 transition-all text-left"
              >
                <span className="truncate pr-2">{hazardCategory}</span>
                <ChevronDown className={`size-4 text-muted-foreground shrink-0 transition-transform duration-200 ${isDropdownOpen ? "rotate-180 text-primary" : ""}`} />
              </button>

              {isDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsDropdownOpen(false)}
                  />
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl border border-border bg-card p-1 shadow-xl space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 max-h-60 overflow-y-auto">
                    {categories.map((cat) => {
                      const isSelected = hazardCategory === cat
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setHazardCategory(cat)
                            setIsDropdownOpen(false)
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? "bg-primary/10 text-primary font-bold"
                              : "text-foreground hover:bg-muted/60 font-medium"
                          }`}
                        >
                          <span className="truncate pr-2">{cat}</span>
                          {isSelected && <Check className="size-3.5 text-primary shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Potential Severity if Not Fixed:
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: "low", label: "LOW", color: "bg-emerald-600 text-white ring-emerald-500/30" },
                  { id: "medium", label: "MED", color: "bg-amber-600 text-white ring-amber-500/30" },
                  { id: "high", label: "HIGH", color: "bg-orange-600 text-white ring-orange-500/30" },
                  { id: "critical", label: "CRIT", color: "bg-rose-600 text-white ring-rose-500/30" },
                ] as const
              ).map((sev) => {
                const isSelected = severity === sev.id
                return (
                  <button
                    key={sev.id}
                    type="button"
                    onClick={() => setSeverity(sev.id)}
                    className={`h-9 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all shadow-2xs active:scale-95 cursor-pointer ${
                      isSelected
                        ? `${sev.color} shadow-xs ring-2`
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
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
                <AlertTriangle className="size-2.5 mr-1 text-rose-600" />
                {isCapturing === "before" ? "Snapping..." : "Captured"}
              </Badge>
            </div>

            <div className="h-24 rounded-xl bg-card border border-rose-200/80 dark:border-rose-900/40 flex flex-col items-center justify-center p-2 text-foreground relative overflow-hidden shadow-2xs">
              <div className="size-8 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-600 mb-1.5 group-hover:scale-110 transition-transform">
                <Camera className="size-4" />
              </div>
              <span className="text-[10px] font-bold text-rose-900 dark:text-rose-300 leading-tight">
                Unsecured Deck Hole
              </span>
              <span className="text-[9px] text-muted-foreground font-mono mt-0.5">06:42 AM • GPS Tagged</span>
            </div>
            <p className="text-[9px] text-rose-600 font-bold">Tap to Re-take Photo</p>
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
                <CheckCircle2 className="size-2.5 mr-1 text-emerald-600" />
                {isCapturing === "after" ? "Snapping..." : "Corrected"}
              </Badge>
            </div>

            <div className="h-24 rounded-xl bg-card border border-emerald-200/80 dark:border-emerald-900/40 flex flex-col items-center justify-center p-2 text-foreground relative overflow-hidden shadow-2xs">
              <div className="size-8 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-600 mb-1.5 group-hover:scale-110 transition-transform">
                <Wrench className="size-4" />
              </div>
              <span className="text-[10px] font-bold text-emerald-900 dark:text-emerald-300 leading-tight">
                Screwed & Marked HOLE
              </span>
              <span className="text-[9px] text-muted-foreground font-mono mt-0.5">06:49 AM • Verified</span>
            </div>
            <p className="text-[9px] text-emerald-700 font-bold">Tap to Re-take Photo</p>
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
                Hazard Observation Description:
              </label>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleVoiceDesc}
                className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
              >
                <Mic className="size-3" />
                <span>Dictate</span>
              </Button>
            </div>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="text-xs font-medium rounded-2xl border-border/80 min-h-[78px] resize-none leading-relaxed [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              rows={2}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Immediate Corrective Action Taken:
              </label>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleVoiceAction}
                className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
              >
                <Mic className="size-3" />
                <span>Dictate</span>
              </Button>
            </div>
            <Textarea
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
              className="text-xs font-medium rounded-2xl border-border/80 min-h-[78px] resize-none leading-relaxed [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              rows={2}
            />
          </div>
        </div>
      </div>

      {/* Submit Action Button */}
      <div className="pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full text-xs font-black gap-2 h-12 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md active:scale-98 transition-all cursor-pointer"
        >
          <ShieldCheck className="size-4.5" />
          <span>{isSubmitting ? "Submitting Log..." : "Submit Near-Miss & Broadcast to Safety Team"}</span>
        </Button>
      </div>
    </div>
  )
}
