import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Mic,
  ShieldCheck,
} from "lucide-react"

export function NearMissModule() {
  const {
    closeModule,
    activeJob,
    bossEmail,
    openVoiceModal,
    addSubmission,
    language,
  } = useApp()

  const [hazardCategory, setHazardCategory] = React.useState("Fall Hazard / Unprotected Opening")
  const [severity, setSeverity] = React.useState<"low" | "medium" | "high" | "critical">("high")
  const [description, setDescription] = React.useState(
    "Unsecured 3/4-inch plywood cover over 2x2 ft HVAC duct opening was displaced by forklift traffic. Worker almost stepped through."
  )
  const [correctiveAction, setCorrectiveAction] = React.useState(
    "Re-centered plywood cover, screwed into concrete deck, painted fluorescent orange with 'HOLE / HOYO' warning label."
  )
  const [hasBeforePhoto] = React.useState(true)
  const [hasAfterPhoto] = React.useState(true)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          Module 10/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <Sparkles className="size-5" />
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
        <div className="rounded-2xl border border-primary/20 bg-card p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">AI Vision Hazard Suggestion</p>
              <p className="text-[10px] text-muted-foreground">Classified from photo & description</p>
            </div>
          </div>
          <InvisibleAIPill label="Category: Fall Hazard" confidence="96%" />
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              1. Hazard Classification & Severity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Hazard Category:
              </label>
              <select
                value={hazardCategory}
                onChange={(e) => setHazardCategory(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs"
              >
                <option value="Fall Hazard / Unprotected Opening">Fall Hazard / Unprotected Hole</option>
                <option value="Housekeeping / Trip & Impalement">Housekeeping / Trip & Impalement</option>
                <option value="Electrical / GFCI / Cord Damage">Electrical / GFCI / Cord Damage</option>
                <option value="Struck-by / Heavy Equipment">Struck-by / Heavy Equipment</option>
                <option value="Chemical / Silica Exposure">Chemical / Silica Exposure</option>
                <option value="Scaffolding / Ladder Defect">Scaffolding / Ladder Defect</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Potential Severity if Not Fixed:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(["low", "medium", "high", "critical"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all ${
                      severity === sev
                        ? sev === "critical"
                          ? "border-rose-600 bg-rose-600 text-white"
                          : sev === "high"
                          ? "border-amber-600 bg-amber-600 text-white"
                          : "border-primary bg-primary text-white"
                        : "border-border bg-muted/20 text-muted-foreground"
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              2. Photographic Evidence (Before & After)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-3 text-center space-y-2">
                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                  Hazard (Before)
                </span>
                <div className="h-24 rounded-xl bg-muted/80 border border-rose-200 flex items-center justify-center text-foreground overflow-hidden relative">
                  <span className="text-[10px] font-semibold text-rose-800 bg-rose-100/90 border border-rose-300 px-2 py-1 rounded-full shadow-2xs">
                    Unsecured Deck Hole
                  </span>
                </div>
                <Badge variant="outline" className="text-[9px] text-rose-600 border-rose-500/30">
                  <CheckCircle2 className="size-2.5 mr-1" />
                  Captured
                </Badge>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-center space-y-2">
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  Fixed (After)
                </span>
                <div className="h-24 rounded-xl bg-muted/80 border border-emerald-200 flex items-center justify-center text-foreground overflow-hidden relative">
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2 py-1 rounded-full shadow-2xs">
                    Screwed & Marked HOLE
                  </span>
                </div>
                <Badge variant="outline" className="text-[9px] text-emerald-600 border-emerald-500/30">
                  <CheckCircle2 className="size-2.5 mr-1" />
                  Corrected
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              3. Hazard Narrative & Corrective Action
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Hazard / Near-Miss Description:
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleVoiceDesc}
                  className="h-5 text-[10px] text-primary gap-1"
                >
                  <Mic className="size-2.5" />
                  Dictate
                </Button>
              </div>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-xs"
                rows={2}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Immediate Corrective Action Implemented:
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleVoiceAction}
                  className="h-5 text-[10px] text-primary gap-1"
                >
                  <Mic className="size-2.5" />
                  Dictate
                </Button>
              </div>
              <Textarea
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
                className="text-xs"
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <ShieldCheck className="size-4" />
            Submit Near-Miss & Share with Safety Team
          </Button>
        </div>
      </div>
  )
}
