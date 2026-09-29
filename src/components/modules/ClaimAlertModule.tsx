import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import {
  ArrowLeft,
  AlertTriangle,
  Car,
  UserX,
  Building,
  Wrench,
  Camera,
  Mic,
  Send,
  Bell,
  ShieldAlert,
  PhoneCall,
  CheckCircle2,
  CheckSquare,
  Square,
  Gavel,
  Shield,
  AlertCircle,
} from "lucide-react"

export function ClaimAlertModule() {
  const {
    closeModule,
    activeJob,
    crew,
    brokerEmail,
    bossEmail,
    openVoiceModal,
    addSubmission,
    language,
    t,
  } = useApp()

  const [claimType, setClaimType] = React.useState<"auto" | "wc" | "gl" | "equipment">("auto")
  const [incidentDate, setIncidentDate] = React.useState(new Date().toISOString().split("T")[0])
  const [incidentTime, setIncidentTime] = React.useState("08:30 AM")
  const [incidentLocation, setIncidentLocation] = React.useState(`${activeJob.name} - South Gate Entrance`)
  const [description, setDescription] = React.useState(
    "While backing into unloading stall, Company F-550 truck was grazed by delivery flatbed. No injuries reported."
  )
  const [policeReportNumber, setPoliceReportNumber] = React.useState("LAPD-26-881920")
  const [otherPartyName, setOtherPartyName] = React.useState("Mark Johnson (Driver)")
  const [otherPartyPhone, setOtherPartyPhone] = React.useState("(213) 555-9011")
  const [otherPartyInsurance, setOtherPartyInsurance] = React.useState("Travelers Policy #TRV-89104")
  const [photosCount, setPhotosCount] = React.useState(2)
  const [isEMSConfirmed, setIsEMSConfirmed] = React.useState(true)
  const [isGCNotified, setIsGCNotified] = React.useState(true)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleVoiceDescription = () => {
    openVoiceModal("Claim Incident Summary", (transcript) => {
      setDescription(transcript)
    })
  }

  const handleSubmitClaim = async () => {
    if (!isEMSConfirmed || !isGCNotified) return
    setIsSubmitting(true)

    await addSubmission({
      moduleType: "claim_alert",
      title: `NOTICE OF CLAIM ALERT: ${claimType.toUpperCase()} Incident at ${activeJob.name}`,
      data: {
        claimType,
        incidentDate,
        incidentTime,
        location: incidentLocation,
        description,
        policeReportNumber,
        otherParty: {
          name: otherPartyName,
          phone: otherPartyPhone,
          insurance: otherPartyInsurance,
        },
        mandatoryAffirmations: {
          emsOffered: isEMSConfirmed,
          gcNotified: isGCNotified,
        },
        highPrioritySMSDispatched: true,
      },
      recipients: [brokerEmail, bossEmail, "claims-hotline@reliableriskmgmt.com"],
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

        <Badge variant="destructive" className="bg-rose-600 text-white text-[10px] font-bold px-2.5 py-0.5 animate-pulse">
          Priority Red • Module 6/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-card p-4 text-foreground shadow-2xs border border-rose-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5">
            <AlertCircle className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Aviso de Reclamo / Siniestro" : "Notice of Claim Alert"}
              </h2>
              <Badge variant="destructive" className="text-[9.5px] font-bold shrink-0">
                Immediate Notice
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Notificación legal inmediata, contención de riesgos y transmisión instantánea a aseguradora y gerencia."
                : "Immediate legal notification, risk containment, and incident broadcasting protocol to carrier and boss."}
            </p>
          </div>
        </div>
      </div>

        {/* Claim Category Selector */}
        <div className="space-y-1.5">
          <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
            Incident / Claim Category
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setClaimType("auto")}
              className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                claimType === "auto"
                  ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/30"
              }`}
            >
              <Car className="size-5" />
              <span>Auto Collision</span>
            </button>

            <button
              type="button"
              onClick={() => setClaimType("wc")}
              className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                claimType === "wc"
                  ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/30"
              }`}
            >
              <UserX className="size-5" />
              <span>Workers' Comp</span>
            </button>

            <button
              type="button"
              onClick={() => setClaimType("gl")}
              className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                claimType === "gl"
                  ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/30"
              }`}
            >
              <Building className="size-5" />
              <span>General Liability</span>
            </button>

            <button
              type="button"
              onClick={() => setClaimType("equipment")}
              className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                claimType === "equipment"
                  ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/30"
              }`}
            >
              <Wrench className="size-5" />
              <span>Equipment Loss</span>
            </button>
          </div>
        </div>

        {/* Incident Details Card */}
        <div className="rounded-3xl border border-border bg-card p-4 shadow-md space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
            Incident Description & Location
          </h4>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10.5px] font-bold text-muted-foreground block mb-1">Date:</label>
              <Input type="date" value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} className="text-xs h-9" />
            </div>
            <div>
              <label className="text-[10.5px] font-bold text-muted-foreground block mb-1">Time:</label>
              <Input value={incidentTime} onChange={(e) => setIncidentTime(e.target.value)} className="text-xs h-9" />
            </div>
          </div>

          <div>
            <label className="text-[10.5px] font-bold text-muted-foreground block mb-1">Specific Location:</label>
            <Input value={incidentLocation} onChange={(e) => setIncidentLocation(e.target.value)} className="text-xs h-9" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10.5px] font-bold text-muted-foreground">Incident Summary:</label>
              <Button type="button" variant="ghost" size="xs" onClick={handleVoiceDescription} className="h-5 text-[10px] text-primary gap-1">
                <Mic className="size-2.5" /> Voice Dictate
              </Button>
            </div>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="text-xs" rows={2.5} />
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5">
              <Camera className="size-3.5 text-primary" /> {photosCount} Evidence Photos Attached
            </span>
            <Button size="xs" variant="outline" onClick={() => setPhotosCount((c) => c + 1)} className="text-xs h-7">
              + Add Photo
            </Button>
          </div>
        </div>

        {/* Mandatory Legal Affirmations (Exact Match with Image 8) */}
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-4 shadow-md space-y-3">
          <div className="flex items-center gap-2">
            <Gavel className="size-4 text-amber-600 dark:text-amber-400" />
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
              4. Mandatory Legal Affirmations
            </h4>
          </div>

          {/* Affirmation 1 */}
          <div
            onClick={() => setIsEMSConfirmed(!isEMSConfirmed)}
            className="p-3.5 rounded-2xl border border-border bg-card shadow-2xs cursor-pointer flex items-start gap-3 transition-all hover:bg-muted/30"
          >
            {isEMSConfirmed ? (
              <CheckSquare className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Square className="size-5 text-muted-foreground shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-foreground leading-snug">
                I certify that emergency medical services (EMS) have been offered or dispatched if required by on-site conditions.
              </p>
              <p className="text-[10px] text-muted-foreground">
                Mandatory OSHA standard protocol affirmation.
              </p>
            </div>
          </div>

          {/* Affirmation 2 */}
          <div
            onClick={() => setIsGCNotified(!isGCNotified)}
            className="p-3.5 rounded-2xl border border-border bg-card shadow-2xs cursor-pointer flex items-start gap-3 transition-all hover:bg-muted/30"
          >
            {isGCNotified ? (
              <CheckSquare className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Square className="size-5 text-muted-foreground shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-foreground leading-snug">
                I have notified General Contractor Site Super (Turner JV - Lead Superintendent on duty).
              </p>
              <p className="text-[10px] text-muted-foreground">
                Verbal contact acknowledged via Radio Channel 4 at 07:18 AM.
              </p>
            </div>
          </div>
        </div>

        {/* Action Button: Transmit Claim Alert & Notify Management */}
        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            onClick={handleSubmitClaim}
            disabled={isSubmitting || !isEMSConfirmed || !isGCNotified}
            className="w-full h-12 text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md gap-2"
          >
            <Send className="size-4" />
            TRANSMIT CLAIM ALERT & NOTIFY MANAGEMENT
          </Button>

          {/* Immediate Chain of Custody Notice */}
          <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-start gap-2.5">
            <Shield className="size-4 text-primary shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Immediate Chain of Custody:</strong> Automatically dispatches Priority SMS and push notifications to Dan Vance (Safety Director), Apex Corporate Risk Desk, and Liberty Mutual Claims Center.
            </p>
          </div>
        </div>
      </div>
  )
}
