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
} from "lucide-react"

export function JHAModule() {
  const {
    closeModule,
    activeJob,
    crew,
    activeCrewIds,
    toggleWorkerActive,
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
    <div className="flex flex-col min-h-full bg-background animate-in fade-in duration-200">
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
            {language === "es" ? "Plan JHA / Tareas Previas" : "JHA / Pre-Task Safety Plan"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Activity Hazard Analysis & Crew Acknowledgment
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 11/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        {/* Activity Template Quick Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Select Today's Work Activity:
          </label>
          <div className="space-y-2">
            {MOCK_JHA_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => handleSelectTemplate(tpl)}
                className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                  selectedTemplateId === tpl.id
                    ? "border-primary bg-primary/10 shadow-xs ring-2 ring-primary/20"
                    : "border-border bg-card hover:bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">{tpl.activity}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {tpl.trade.split("&")[0]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Suggested Hazards & Controls Header */}
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">AI Controls Suggested</p>
              <p className="text-[10px] text-muted-foreground">All items fully editable by foreman</p>
            </div>
          </div>
          <InvisibleAIPill label="Cal/OSHA Pre-Filled" confidence="100%" />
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
                className="flex items-center justify-between p-2 rounded-xl border border-border/60 bg-muted/20"
              >
                <span className="leading-snug">{hazard}</span>
                <button
                  type="button"
                  onClick={() => setHazards((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-muted-foreground hover:text-destructive p-1"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}

            <div className="flex items-center gap-2 pt-1">
              <Input
                placeholder="Add custom hazard..."
                value={newHazard}
                onChange={(e) => setNewHazard(e.target.value)}
                className="text-xs h-8"
              />
              <Button type="button" size="xs" onClick={handleAddHazard} className="h-8 gap-1">
                <Plus className="size-3" /> Add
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
                  className="flex items-center gap-2 p-2 rounded-xl bg-background border border-border/50"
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
                className="flex items-center justify-between p-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                  <span className="leading-snug">{control}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setControls((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-muted-foreground hover:text-destructive p-1"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}

            <div className="flex items-center gap-2 pt-1">
              <Input
                placeholder="Add custom control..."
                value={newControl}
                onChange={(e) => setNewControl(e.target.value)}
                className="text-xs h-8"
              />
              <Button type="button" size="xs" onClick={handleAddControl} className="h-8 gap-1">
                <Plus className="size-3" /> Add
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
                    className={`p-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isAcknowledged
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border/60 opacity-60"
                    }`}
                  >
                    <span className="truncate font-semibold">{worker.name}</span>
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
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Complete & Submit JHA Pre-Task Plan
          </Button>
        </div>
      </div>
    </div>
  )
}
