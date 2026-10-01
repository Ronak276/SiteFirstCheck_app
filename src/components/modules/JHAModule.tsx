import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_JHA_TEMPLATES } from "@/data/mockData"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  FileCheck2,
  Sparkles,
  Shield,
  CheckCircle2,
  Users,
  Send,
  Save,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  ClipboardList,
  QrCode,
} from "lucide-react"

export function JHAModule() {
  const {
    closeModule,
    activeJob,
    crew,
    activeCrewIds,
    toggleWorkerActive,
    repeatLastCrew,
    bossEmail,
    addSubmission,
    language,
    t,
  } = useApp()

  const [selectedTemplateId, setSelectedTemplateId] = React.useState("jha-01")
  const currentTemplate = MOCK_JHA_TEMPLATES.find((t) => t.id === selectedTemplateId) || MOCK_JHA_TEMPLATES[0]

  const [activityName, setActivityName] = React.useState(currentTemplate.activity)
  const [hazards, setHazards] = React.useState<string[]>(currentTemplate.hazards)
  const [ppeList, setPpeList] = React.useState<string[]>(currentTemplate.requiredPPE)
  const [controls, setControls] = React.useState<string[]>(currentTemplate.controlMeasures)
  const [newHazard, setNewHazard] = React.useState("")
  const [newControl, setNewControl] = React.useState("")
  const [signatureData, setSignatureData] = React.useState("")
  const [showQRModal, setShowQRModal] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSelectTemplate = (tpl: typeof MOCK_JHA_TEMPLATES[0]) => {
    setSelectedTemplateId(tpl.id)
    setActivityName(tpl.activity)
    setHazards(tpl.hazards)
    setPpeList(tpl.requiredPPE)
    setControls(tpl.controlMeasures)
  }

  const handleAddHazard = () => {
    if (newHazard) {
      setHazards((prev) => [...prev, newHazard])
      setNewHazard("")
    }
  }

  const handleAddControl = () => {
    if (newControl) {
      setControls((prev) => [...prev, newControl])
      setNewControl("")
    }
  }

  const attendingCrew = crew.filter((w) => activeCrewIds.includes(w.id))

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "jha",
      title: `JHA Pre-Task Plan: ${activityName} - ${activeJob.name}`,
      data: {
        activityName,
        hazards,
        ppeList,
        controlMeasures: controls,
        acknowledgedCrew: attendingCrew.map((c) => c.name),
        date: new Date().toISOString().split("T")[0],
      },
      recipients: [bossEmail, "safety@titanconcrete-ca.com"],
      signatureUri: signatureData,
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
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <ClipboardList className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Plan JHA / Tareas Previas" : "JHA / Pre-Task Safety Plan"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 bg-primary/5 shrink-0">
                AHA Analysis
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Análisis de riesgos por actividad, mitigación de peligros y firma obligatoria del equipo."
                : "Activity Hazard Analysis (AHA), step sequence controls, and mandatory crew sign-off."}
            </p>
          </div>
        </div>
      </div>
      {/* Activity Template Quick Selector Card */}
      <Card className="shadow-xs border-border/80">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Work Activity & Hazard Scope
            </CardTitle>
            <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20 font-bold">
              3 Scopes
            </Badge>
          </div>
          <CardDescription className="text-xs text-muted-foreground">
            Select today's active scope of work to auto-load OSHA controls:
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 pt-0">
          <div className="space-y-2">
            {MOCK_JHA_TEMPLATES.map((tpl) => {
              const isSelected = selectedTemplateId === tpl.id
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 active:scale-[0.99] ${
                    isSelected
                      ? "border-primary bg-gradient-to-r from-primary/15 via-primary/5 to-card shadow-xs ring-2 ring-primary/20"
                      : "border-border bg-card/60 hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-foreground text-xs leading-snug">
                      {tpl.activity}
                    </span>
                    <Badge
                      variant={isSelected ? "default" : "secondary"}
                      className="text-[9.5px] shrink-0 font-bold whitespace-nowrap"
                    >
                      {tpl.trade.split("&")[0].trim()}
                    </Badge>
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Suggested Hazards & Controls Banner */}
      <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-card p-3.5 shadow-2xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-xl bg-primary/15 text-primary shrink-0">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">AI Hazard Controls Suggested</p>
              <p className="text-[10px] text-muted-foreground truncate">Cal/OSHA & trade standard pre-filled</p>
            </div>
          </div>

          <InvisibleAIPill label="Cal/OSHA" confidence="100%" />
        </div>
      </div>

      {/* Hazards Identified */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
            1. Identified Hazards for This Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 pt-0 text-xs">
          {hazards.map((hazard, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20 gap-2"
            >
              <span className="leading-snug">{hazard}</span>
              <button
                type="button"
                onClick={() => setHazards((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-muted-foreground hover:text-destructive p-1 shrink-0"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}

          <div className="flex items-center gap-2 pt-1">
            <Input
              placeholder="Add custom hazard..."
              value={newHazard}
              onChange={(e) => setNewHazard(e.target.value)}
              className="text-xs h-9"
            />
            <Button type="button" size="xs" onClick={handleAddHazard} className="h-9 px-3 gap-1">
              <Plus className="size-3.5" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Required PPE */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
            2. Mandatory Personal Protective Equipment (PPE)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 pt-0 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ppeList.map((ppe, i) => (
              <div
                key={i}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-background border border-border/60"
              >
                <Shield className="size-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-medium">{ppe}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Control Measures & Engineering Safeguards */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
            3. Control Measures & Engineering Safeguards
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 pt-0 text-xs">
          {controls.map((control, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                <span className="leading-snug text-[11px]">{control}</span>
              </div>
              <button
                type="button"
                onClick={() => setControls((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-muted-foreground hover:text-destructive p-1 shrink-0"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}

          <div className="flex items-center gap-2 pt-1">
            <Input
              placeholder="Add custom control..."
              value={newControl}
              onChange={(e) => setNewControl(e.target.value)}
              className="text-xs h-9"
            />
            <Button type="button" size="xs" onClick={handleAddControl} className="h-9 px-3 gap-1">
              <Plus className="size-3.5" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Crew Sign-Off & Acknowledgment */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Users className="size-3.5" />
              4. Crew Acknowledged ({attendingCrew.length} Workers)
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={repeatLastCrew}
                className="text-[10px] h-6 text-primary border-primary/30 hover:bg-primary/10 rounded-lg font-bold"
              >
                {t.repeatLastCrew || "Repeat Last Crew"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => setShowQRModal(true)}
                className="text-[10px] h-6 gap-1 rounded-lg font-bold bg-muted hover:bg-muted/80"
              >
                <QrCode className="size-3" />
                <span>QR Sign-In</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {crew.map((worker) => {
              const isAcknowledged = activeCrewIds.includes(worker.id)
              return (
                <div
                  key={worker.id}
                  onClick={() => toggleWorkerActive(worker.id)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    isAcknowledged
                      ? "border-primary bg-primary/5 text-foreground font-semibold"
                      : "border-border/60 opacity-60"
                  }`}
                >
                  <span className="truncate font-medium">{worker.name}</span>
                  {isAcknowledged ? (
                    <CheckSquare className="size-3.5 text-primary shrink-0" />
                  ) : (
                    <Square className="size-3.5 text-muted-foreground shrink-0" />
                  )}
                </div>
              )
            })}
          </div>

          <SignaturePad onSave={setSignatureData} label="Foreman Pre-Task Verification Signature" />
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="pt-2">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || attendingCrew.length === 0}
          className="w-full text-xs font-bold gap-2 shadow-lg h-11 cursor-pointer"
        >
          <Send className="size-4" />
          Complete & Submit JHA Pre-Task Plan
        </Button>
      </div>
      {/* Touchless QR Code Crew Sign-In Modal */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-card p-5 shadow-2xl border border-border space-y-4 text-center">
            <div className="flex items-center justify-between pb-1 border-b border-border/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Touchless JHA Crew Sign-In
              </h3>
              <button
                type="button"
                onClick={() => setShowQRModal(false)}
                className="size-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground font-bold text-xs"
              >
                ✕
              </button>
            </div>
            
            <p className="text-xs text-muted-foreground">
              Workers scan this QR code on their phones to confirm hazard acknowledgment and digitally sign.
            </p>

            <div className="flex justify-center py-2">
              <div className="p-4 bg-white rounded-2xl shadow-inner border border-slate-200">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=https://rrm-safety.app/jha-sign/apex-tower-8841"
                  alt="Crew JHA QR Code"
                  className="size-36 rounded-lg"
                />
              </div>
            </div>

            <p className="text-[10.5px] font-mono text-primary font-bold">
              JOB #8841 • {activeJob.name}
            </p>

            <Button
              type="button"
              onClick={() => {
                repeatLastCrew();
                setShowQRModal(false);
              }}
              className="w-full h-10 text-xs font-bold bg-primary text-primary-foreground rounded-2xl"
            >
              Simulate 4 Worker Sign-Ins Received
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

