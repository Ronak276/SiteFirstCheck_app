import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SignaturePad } from "@/components/common/SignaturePad"
import {
  ShieldCheck,
  CheckCircle2,
  Flag,
  Camera,
  MapPin,
  Send,
  Save,
  AlertTriangle,
  HardHat,
  Shield,
  Layers,
  Wrench,
  Truck,
  Clock,
  Check,
  Activity,
  Sparkles,
  ShieldAlert,
  ChevronRight,
} from "lucide-react"

type CheckStatus = "pass" | "flag" | "na" | "corrected"

export function SafetyView() {
  const {
    activeJob,
    addSubmission,
    openModule,
    bossEmail,
    foremanName,
    language,
  } = useApp()
  const isEs = language === "es"

  const [activeStep, setActiveStep] = React.useState<1 | 2>(1)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [signatureData, setSignatureData] = React.useState("")
  const [photoCount, setPhotoCount] = React.useState(0)

  // Step 1 Checkpoint States
  const [check1, setCheck1] = React.useState<CheckStatus>("pass")
  const [check2, setCheck2] = React.useState<CheckStatus>("pass")
  const [check3, setCheck3] = React.useState<CheckStatus>("pass")
  const [check4, setCheck4] = React.useState<CheckStatus>("pass")

  // Step 2 Checkpoint States
  const [check5, setCheck5] = React.useState<CheckStatus>("pass")
  const [check6, setCheck6] = React.useState<CheckStatus>("pass")
  const [check7, setCheck7] = React.useState<CheckStatus>("pass")
  const [check8, setCheck8] = React.useState<CheckStatus>("pass") // Formwork shoring pin & wedges remediated

  // Dynamic Progress Calculations
  const step1Items = [check1, check2, check3, check4]
  const step1Passed = step1Items.filter((s) => s === "pass" || s === "corrected" || s === "na").length
  const step1Flagged = step1Items.filter((s) => s === "flag").length
  const step1Percent = Math.round((step1Passed / step1Items.length) * 100)

  const step2Items = [check5, check6, check7, check8]
  const step2Passed = step2Items.filter((s) => s === "pass" || s === "corrected" || s === "na").length
  const step2Flagged = step2Items.filter((s) => s === "flag").length
  const step2Percent = Math.round((step2Passed / step2Items.length) * 100)

  const renderBadge = (status: CheckStatus) => {
    switch (status) {
      case "pass":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-800 border-0 text-[9.5px] font-bold px-2 py-0.5 whitespace-nowrap shrink-0">
            {isEs ? "APROBADO" : "PASSED"}
          </Badge>
        )
      case "flag":
        return (
          <Badge className="bg-rose-500/20 text-rose-800 border-0 text-[9.5px] font-bold px-2 py-0.5 whitespace-nowrap shrink-0 animate-pulse">
            {isEs ? "MARCADO" : "FLAGGED"}
          </Badge>
        )
      case "corrected":
        return (
          <Badge className="bg-amber-500/20 text-amber-900 border-0 text-[9.5px] font-bold px-2 py-0.5 whitespace-nowrap shrink-0">
            {isEs ? "CORREGIDO" : "CORRECTED"}
          </Badge>
        )
      case "na":
        return (
          <Badge className="bg-slate-200 text-slate-800 border-0 text-[9.5px] font-bold px-2 py-0.5 whitespace-nowrap shrink-0">
            N/A
          </Badge>
        )
    }
  }

  const renderActionButtons = (
    currentStatus: CheckStatus,
    onChange: (status: CheckStatus) => void,
    remediation?: { flagged: string; fixed: string }
  ) => {
    const defaultRemediation = remediation || {
      flagged: "Identified safety deviation during morning deck walk.",
      fixed: "Remediated and brought into full OSHA compliance on-site (06:49 AM).",
    }

    return (
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-3 gap-2">
          {/* PASS BUTTON */}
          <button
            type="button"
            onClick={() => onChange("pass")}
            className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer ${
              currentStatus === "pass"
                ? "bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-500/30 font-extrabold"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Check className="size-3.5" /> {isEs ? "APROBAR" : "PASS"}
          </button>

          {/* FLAG / CORRECTED BUTTON */}
          <button
            type="button"
            onClick={() => {
              if (currentStatus === "flag") {
                onChange("corrected")
              } else if (currentStatus === "corrected") {
                onChange("flag")
              } else {
                onChange("flag")
              }
            }}
            className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer ${
              currentStatus === "flag"
                ? "bg-rose-600 text-white shadow-xs ring-2 ring-rose-500/30 font-extrabold"
                : currentStatus === "corrected"
                ? "bg-amber-600 text-white shadow-xs ring-2 ring-amber-500/30 font-extrabold"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {currentStatus === "corrected" ? (
              <>
                <CheckCircle2 className="size-3.5 shrink-0" /> {isEs ? "CORREGIDO" : "CORRECTED"}
              </>
            ) : (
              <>
                <Flag className="size-3.5 shrink-0" /> {isEs ? "MARCAR" : "FLAG"}
              </>
            )}
          </button>

          {/* N/A BUTTON */}
          <button
            type="button"
            onClick={() => onChange("na")}
            className={`h-10 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-95 cursor-pointer ${
              currentStatus === "na"
                ? "bg-slate-300 text-slate-900 font-extrabold shadow-xs border border-slate-400 ring-2 ring-slate-400/30"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            N/A
          </button>
        </div>

        {/* Dynamic State Feedback: Flagged Alert */}
        {currentStatus === "flag" && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs flex items-center justify-between text-rose-950 animate-in fade-in duration-200">
            <span className="flex items-center gap-2 font-medium min-w-0 pr-2">
              <AlertTriangle className="size-4 text-rose-600 shrink-0" />
              <span className="truncate leading-snug">{isEs ? "Riesgo marcado. Toca al resolver." : "Hazard flagged. Tap when resolved."}</span>
            </span>
            <Button
              size="xs"
              onClick={() => onChange("corrected")}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-7 px-3 text-[10.5px] rounded-lg shrink-0 active:scale-95 shadow-2xs"
            >
              {isEs ? "Marcar Corregido" : "Mark Fixed"}
            </Button>
          </div>
        )}

        {/* Dynamic State Feedback: Corrected Resolution Log */}
        {currentStatus === "corrected" && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5 text-amber-950 animate-in fade-in duration-200 shadow-2xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <AlertTriangle className="size-4 text-amber-600 shrink-0" />
              <span>{isEs ? "Corrección Registrada en Sitio:" : "Logged On-Site Correction:"}</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              <span className="font-bold text-rose-600">{isEs ? "Marcado:" : "Flagged:"}</span> {defaultRemediation.flagged}
            </p>
            <p className="text-[11px] leading-relaxed">
              <span className="font-bold text-emerald-700">{isEs ? "Corregido:" : "Fixed:"}</span> {defaultRemediation.fixed}
            </p>
          </div>
        )}
      </div>
    )
  }

  const handleCompleteChecklist = async () => {
    setIsSubmitting(true)
    localStorage.setItem("service_safety_draft_daily_checklist", JSON.stringify({ timestamp: new Date().toLocaleTimeString(), data: { passedCount: step1Passed + step2Passed, failedCount: step1Flagged + step2Flagged } }));
    await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Daily Safety Inspection Checklist (2-Step Verified) - ${activeJob.name}`,
        data: {
          jobSiteName: activeJob.name,
          jobNumber: activeJob.jobNumber,
          step1: { ppe: check1, fallProtection: check2, formwork: check3, scaffold: check4 },
          step2: { pumps: check5, craneClearance: check6, housekeeping: check7, shoringPins: check8 },
          photoCount,
          gpsCoords: "37.7749° N, 122.4194° W (±1.2m)",
          geofenceStatus: "Verified Valid",
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )
    setIsSubmitting(false)
  }

  const handleSaveDraft = async () => {
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "daily_checklist",
        title: `Draft Daily Safety Checklist - ${activeJob.name}`,
        data: {
          jobSiteName: activeJob.name,
          step1: { ppe: check1, fallProtection: check2, formwork: check3, scaffold: check4 },
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      true
    )
    setIsSubmitting(false)
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Job & Shift Header Banner - Pure Clean Light Style */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="size-3.5 text-primary shrink-0" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground truncate font-semibold">
              {activeJob.name} • {activeJob.trade || "Site Operations"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/25 text-[10px] font-mono font-bold shrink-0">
            <span className="size-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <span>{isEs ? "SINCRONIZACIÓN ACTIVA" : "LIVE SYNC ACTIVE"}</span>
          </div>
        </div>

        <h2 className="text-base font-black tracking-tight leading-snug text-foreground">
          {language === "es"
            ? `Inspección Diaria de Seguridad - ${activeJob.trade || "General"}`
            : `${activeJob.trade || "Site Safety"} Daily Field Inspection`}
        </h2>

        <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2.5 font-medium">
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-primary" />
            {isEs ? "Turno: Turno Diurno Activo" : "Shift: Active Day Shift"}
          </span>
          <span className="text-primary font-bold">{isEs ? `Asignado: #${activeJob.jobNumber}` : `Assigned: #${activeJob.jobNumber}`}</span>
        </div>
      </div>

      {/* Near-Miss Hazard Companion Launcher */}
      <div className="space-y-2.5">
        <div
          onClick={() => openModule("near_miss")}
          className="p-3.5 rounded-3xl border border-amber-500/30 bg-card hover:border-amber-500/60 text-foreground shadow-2xs cursor-pointer transition-all active:scale-98 space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <div className="size-8.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center">
              <ShieldAlert className="size-4.5" />
            </div>
            <Badge className="bg-amber-500/15 text-amber-800 border-amber-500/30 text-[9px] font-bold px-1.5 py-0">
              AI Vision
            </Badge>
          </div>
          <div>
            <h4 className="text-xs font-bold text-foreground leading-tight group-hover:text-amber-700 transition-colors">
              {isEs ? "Reportar Casi Accidente" : "Report Near-Miss"}
            </h4>
            <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
              {isEs ? "Capturar y corregir riesgos" : "Capture & correct hazards"}
            </p>
          </div>
          <div className="flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-400 pt-0.5">
            <span>{isEs ? "Registrar Riesgo" : "Log Hazard"}</span>
            <ChevronRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      {/* 2-Step Inspection Selector */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-muted/70 border border-border/60">
        <button
          type="button"
          onClick={() => setActiveStep(1)}
          className={`flex items-center justify-between p-3 rounded-xl transition-all ${
            activeStep === 1
              ? "bg-background text-foreground shadow-xs font-bold border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              1
            </span>
            <span className="text-xs text-left leading-tight font-bold">{isEs ? "EPP y Riesgos" : "PPE & Hazards"}</span>
          </div>
          <Badge className={`border-0 text-[9.5px] h-4.5 px-2 font-bold ${
            step1Flagged > 0 ? "bg-rose-500/20 text-rose-800" : "bg-emerald-500/15 text-emerald-800"
          }`}>
            {step1Passed}/4
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setActiveStep(2)}
          className={`flex items-center justify-between p-3 rounded-xl transition-all ${
            activeStep === 2
              ? "bg-background text-foreground shadow-xs font-bold border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              2
            </span>
            <span className="text-xs text-left leading-tight font-bold">{isEs ? "Equipo Pesado" : "Heavy Equip"}</span>
          </div>
          <Badge variant="outline" className="text-[9.5px] h-4.5 px-2 text-amber-700 border-amber-500/30 font-bold bg-amber-500/5">
            {step2Passed}/4
          </Badge>
        </button>
      </div>

      {/* Step Status Pill Banner */}
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-primary/10 border border-primary/20 shadow-2xs gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="size-4.5 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">
            {activeStep === 1
              ? (isEs ? "PASO 1 DE 2: EPP, RIESGOS Y APUNTALAMIENTO" : "STEP 1 OF 2: PPE, SITE HAZARDS & SHORING")
              : (isEs ? "PASO 2 DE 2: EQUIPO Y LOGÍSTICA DE OBRA" : "STEP 2 OF 2: EQUIPMENT & SITE LOGISTICS")}
          </span>
        </div>
        <Badge className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 shadow-2xs whitespace-nowrap shrink-0">
          {activeStep === 1
            ? step1Flagged > 0
              ? `${step1Flagged} ${isEs ? "Marcados" : "Flagged"}`
              : `${step1Percent}% ${isEs ? "Completo" : "Complete"}`
            : step2Flagged > 0
            ? `${step2Flagged} ${isEs ? "Marcados" : "Flagged"}`
            : `${step2Percent}% ${isEs ? "Completo" : "Complete"}`}
        </Badge>
      </div>

      {/* Checkpoint Cards */}
      {activeStep === 1 ? (
        <div className="space-y-4">
          {/* Item 1: PPE */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
                  <HardHat className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "1. Equipo de Protección Personal (EPP)" : "1. Personal Protective Equipment"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {isEs ? "Cumplimiento Nivel B obligatorio para toda la cuadrilla" : "Mandatory Level B site compliance for all 8 crew"}
                  </p>
                </div>
              </div>
              {renderBadge(check1)}
            </div>

            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Hardhats (ANSI Z89)</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>High-Vis Class 2</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Eye Shields / Z87</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Steel-Toe Boots</span>
              </div>
            </div>

            {renderActionButtons(check1, setCheck1, {
              flagged: "Worker #4 eye protection missing at chipping zone.",
              fixed: "Provided ANSI Z87 impact shield from truck inventory (06:45 AM).",
            })}
          </div>

          {/* Item 2: Fall Protection & Perimeter */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Shield className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "2. Protección contra Caídas y Perímetro" : "2. Fall Protection & Perimeter"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {isEs ? "Cables perimetrales y cubiertas de aberturas" : "Deck B perimeter cables & deck hatch covers"}
                  </p>
                </div>
              </div>
              {renderBadge(check2)}
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs text-foreground/90 leading-relaxed">
              Perimeter wire rope <span className="font-bold">42" & 21"</span> tension checked. 3 elevator penetrations planked and marked <span className="font-bold text-rose-600">"HOLE"</span>.
            </div>

            {renderActionButtons(check2, setCheck2, {
              flagged: "Perimeter wire rope sagged at Bay 2 North perimeter.",
              fixed: "Turnbuckles tightened to OSHA 200 lb tension standard (06:50 AM).",
            })}
          </div>

          {/* Item 3: Formwork & Shoring */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
                  <Wrench className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "3. Cimbra y Apuntalamiento" : "3. Formwork & Shoring"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {isEs ? "Auditoría de carga estructural y arriostramiento previo al colado" : "Pre-pour structural load & bracing audit"}
                  </p>
                </div>
              </div>
              {renderBadge(check3)}
            </div>

            <div className="space-y-2 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Rebar impalement caps installed:</span>
                <span className="font-bold text-emerald-700">100% (240 caps)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shore pins engaged & locked:</span>
                <span className="font-bold text-foreground">Audited (Bay 4-8)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Misting containment tarps ready:</span>
                <span className="font-bold text-emerald-700">Deployed</span>
              </div>
            </div>

            {renderActionButtons(check3, setCheck3, {
              flagged: "Loose screw jack wedge at Bay 4 North.",
              fixed: "Tightened & wedged on-site by Carpenter Pete (06:49 AM).",
            })}
          </div>

          {/* Item 4: Scaffold & Ladders */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700">
                  <Layers className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "4. Andamios y Escaleras de Acceso" : "4. Scaffold & Access Ladders"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                    {isEs ? "Torre de escalera este y andamio rodante" : "East stair tower & rolling pump scaffold"}
                  </p>
                </div>
              </div>
              {renderBadge(check4)}
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs text-foreground">
              <CheckCircle2 className="size-4.5 text-emerald-600 shrink-0" />
              <span>Green Tag #8841 signed by Scaffold Competent Person at 06:15.</span>
            </div>

            {renderActionButtons(check4, setCheck4, {
              flagged: "Missing safety toe board on second tier platform.",
              fixed: "Toe board installed and secured before crew access (06:35 AM).",
            })}
          </div>
        </div>
      ) : (
        /* Step 2: Equipment & Site Logistics */
        <div className="space-y-4">
          {/* Item 5: Concrete Pump & Delivery Trucks */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-700">
                  <Truck className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "5. Bomba de Concreto y Camiones" : "5. Concrete Pump & Delivery Trucks"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">Pumping Station North • Putzmeister 38Z</p>
                </div>
              </div>
              {renderBadge(check5)}
            </div>

            <div className="space-y-2 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Outrigger cribbing on solid mudsills & soil bearing checked</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Hopper safety grate locked down & whip checks on 4" slickline</span>
              </div>
            </div>

            {renderActionButtons(check5, setCheck5, {
              flagged: "Pump outrigger pad unlevel on loose aggregate.",
              fixed: "Re-cribbed with heavy timber mudsills & re-tested (06:55 AM).",
            })}
          </div>

          {/* Item 6: Crane Swing & Boom Clearance */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-700">
                  <Activity className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "6. Giro de Grúa y Libramiento Aéreo" : "6. Crane Swing & Overhead Clearance"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">Tower Crane #2 • 50ft Powerline Buffer</p>
                </div>
              </div>
              {renderBadge(check6)}
            </div>

            <div className="space-y-2 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Radius barricades secured with warning flags</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Dedicated signalperson with high-vis vest and two-way radio</span>
              </div>
            </div>

            {renderActionButtons(check6, setCheck6, {
              flagged: "Signalperson radio channel experiencing interference.",
              fixed: "Switched to private safety Channel 4B and confirmed clear audio (06:58 AM).",
            })}
          </div>

          {/* Item 7: Housekeeping & Slurry Control */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700">
                  <Sparkles className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "7. Orden, Limpieza y Control de Lechada" : "7. Housekeeping & Slurry Containment"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">Deck Egress Paths & Washout Pit</p>
                </div>
              </div>
              {renderBadge(check7)}
            </div>

            <div className="space-y-2 p-3 rounded-2xl bg-muted/40 border border-border/40 text-xs">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Concrete washout berm lined with 10-mil poly sheeting</span>
              </div>
              <div className="flex items-center gap-2 text-foreground font-medium">
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                <span>Clear 36-inch continuous walkways maintained along deck</span>
              </div>
            </div>

            {renderActionButtons(check7, setCheck7, {
              flagged: "Rebar tie scraps creating slip hazard at west walkway.",
              fixed: "Swept into containment bins before concrete truck staging (07:02 AM).",
            })}
          </div>

          {/* Item 8: Formwork Shoring Pin & Wedges (Remediated) */}
          <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
                  <Wrench className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-foreground">{isEs ? "8. Pasadores y Cuñas de Apuntalamiento" : "8. Formwork Shoring Pin & Wedges"}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">Final Walk • Bay 4 North Decking</p>
                </div>
              </div>
              {renderBadge(check8)}
            </div>

            {renderActionButtons(check8, setCheck8, {
              flagged: "Loose screw jack wedge at Bay 4 North.",
              fixed: "Tightened & wedged on-site by Carpenter Pete (06:49 AM).",
            })}
          </div>
        </div>
      )}

      {/* Hazard & Site Photos (Optional with Upload) */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Camera className="size-4.5 text-primary" />
            <h4 className="text-xs font-bold text-foreground">{isEs ? "Fotos de Riesgos y Obra (Opcional)" : "Hazard & Site Photos (Optional)"}</h4>
          </div>
          <Badge variant="outline" className="text-[10px] font-bold px-2 py-0.5">
            {photoCount} {isEs ? "Adjuntas" : "Attached"}
          </Badge>
        </div>
        <p className="text-[11px] text-muted-foreground leading-snug">
          {isEs
            ? "Toma fotos con hora y fecha de apuntalamientos, cables perimetrales o riesgos marcados."
            : "Snap timestamped pictures of shore pins, perimeter cables, or flagged pinch points."}
        </p>

        <div className="grid grid-cols-2 gap-3 pt-1">
          {/* Attached Photo 1 */}
          <div className="relative rounded-2xl overflow-hidden border border-border/80 bg-muted/40 aspect-video flex flex-col justify-end p-2 text-white shadow-2xs group">
            <img
              src="/deckb_rebarcaps.jpg"
              alt="Deck B Rebar Caps inspection"
              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="relative z-10 flex items-center justify-between text-[10px] bg-black/60 backdrop-blur-xs p-1.5 px-2 rounded-lg border border-white/20 text-white font-semibold">
              <span className="font-mono truncate">deckb_rebarcaps.jpg</span>
              <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0 ml-1" />
            </div>
          </div>

          {/* Add Photo Button */}
          <button
            type="button"
            onClick={() => setPhotoCount((prev) => prev + 1)}
            className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 flex flex-col items-center justify-center p-3 text-center transition-all cursor-pointer aspect-video active:scale-98"
          >
            <Camera className="size-5 text-primary mb-1" />
            <span className="text-xs font-bold text-foreground">{isEs ? "Agregar Foto de Riesgo" : "Add Hazard Photo"}</span>
            <span className="text-[9.5px] text-muted-foreground">{isEs ? "Con GPS y Hora" : "GPS & Time Tagged"}</span>
          </button>
        </div>
      </div>

      {/* Foreman Signoff & GPS Geofence Lock */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4.5 text-emerald-600" />
            <h4 className="text-xs font-bold text-foreground">{isEs ? "Firma del Capataz y Bloqueo GPS" : "Foreman Sign-off & GPS Lock"}</h4>
          </div>
          <Badge className="bg-emerald-500/15 text-emerald-800 border-0 text-[10px] font-bold px-2.5 py-0.5">
            {isEs ? "GEOCERCA VÁLIDA" : "GEOFENCE VALID"}
          </Badge>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/40 font-mono text-[11px] text-muted-foreground border border-border/50">
          <span className="flex items-center gap-1.5 truncate font-medium">
            <MapPin className="size-3.5 text-primary shrink-0" />
            Deck B • 37.7749° N, 122.4194° W
          </span>
          <span className="font-bold text-foreground shrink-0">±1.2m</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">{foremanName || (isEs ? "Capataz" : "Foreman")} ({isEs ? "Firma Electrónica" : "Electronic Signature"})</span>
            <span className="text-muted-foreground text-[10.5px] font-mono">OSHA ID: #28192-CA</span>
          </div>
          <SignaturePad onSave={setSignatureData} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-2">
        <Button
          type="button"
          onClick={handleCompleteChecklist}
          disabled={isSubmitting}
          className="w-full min-h-12 py-3 px-3 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md gap-2 rounded-2xl active:scale-98 transition-transform whitespace-normal text-center leading-snug"
        >
          <Send className="size-4 shrink-0" />
          <span>
            {language === "es"
              ? "Completar Lista y Enviar al Jefe"
              : "Complete Checklist & Email Boss"}
          </span>
        </Button>

        <p className="text-center text-[10.5px] text-muted-foreground">
          {isEs ? "Destinatario:" : "Recipient:"} <span className="font-semibold text-foreground">{bossEmail}</span> ({isEs ? "Director de Seguridad" : "Safety Director"})
        </p>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSaveDraft}
          disabled={isSubmitting}
          className="w-full h-10 text-xs text-muted-foreground hover:text-foreground gap-1.5 rounded-xl"
        >
          <Save className="size-3.5" />
          {isEs ? "Guardar Borrador sin Conexión" : "Save Offline Draft"}
        </Button>
      </div>
    </div>
  )
}

