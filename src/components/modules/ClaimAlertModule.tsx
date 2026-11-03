import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  Car,
  UserX,
  Building,
  Wrench,
  Camera,
  Mic,
  Send,
  ShieldAlert,
  CheckSquare,
  Square,
  Gavel,
  Shield,
  Plus,
  Clock,
  MapPin,
  Calendar,
} from "lucide-react"

export function ClaimAlertModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    bossEmail,
    openVoiceModal,
    addSubmission,
    language,
  } = useApp()

  const [claimType, setClaimType] = React.useState<"auto" | "wc" | "gl" | "equipment">("auto")
  const handleCategoryChange = (type: "auto" | "wc" | "gl" | "equipment") => {
    setClaimType(type)
    if (type === "wc") {
      setDescription("Employee sustained ankle sprain while descending formwork access. First aid applied on site; routed to designated occupational medical clinic for evaluation.")
      setOtherPartyName("Dr. Robert Chen (Occupational MD)")
      setOtherPartyPhone("(213) 555-2825")
      setOtherPartyInsurance("Downtown Urgent Care & Occ Health")
    } else if (type === "gl") {
      setDescription("Concrete splatter reached visitor parking perimeter fence during pump wash-out. Photographed vehicle surface; owner contact collected for cleaning.")
      setOtherPartyName("Adjacent Property / Vehicle Contact")
      setOtherPartyPhone("(213) 555-7721")
      setOtherPartyInsurance("Third Party Property")
    } else if (type === "equipment") {
      setDescription("Rented telehandler hydraulic fitting failure in staging yard. Fluid containment pads deployed immediately; equipment tagged out of service.")
      setOtherPartyName("Equipment Rental Field Service")
      setOtherPartyPhone("(800) 555-8736")
      setOtherPartyInsurance("Inland Marine Policy #UR-8812")
    } else {
      setDescription("While backing into unloading stall, Company F-550 truck was grazed by delivery flatbed. No injuries reported.")
      setOtherPartyName("Mark Johnson (Driver)")
      setOtherPartyPhone("(213) 555-9011")
      setOtherPartyInsurance("Travelers Policy #TRV-89104")
    }
  }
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-card p-4 text-foreground shadow-2xs border border-rose-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5">
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Aviso de Reclamo / Siniestro" : "Notice of Claim Alert"}
              </h2>
              <Badge className="bg-rose-600 text-white text-[9.5px] font-bold px-2 py-0.5 shadow-2xs shrink-0">
                Immediate Notice
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Notificación legal inmediata, contención de riesgos y transmisión al corredor y gerencia para seguimiento inmediato."
                : "Immediate legal notification, risk containment, and incident broadcasting protocol to carrier and boss."}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Claim Category Selector */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            1
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Incident & Claim Category
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange("auto")}
            className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              claimType === "auto"
                ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/25"
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            <Car className="size-5 shrink-0" />
            <span className="text-xs font-bold">Auto Collision</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange("wc")}
            className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              claimType === "wc"
                ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/25"
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            <UserX className="size-5 shrink-0" />
            <span className="text-xs font-bold">Workers' Comp</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange("gl")}
            className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              claimType === "gl"
                ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/25"
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            <Building className="size-5 shrink-0" />
            <span className="text-xs font-bold">General Liability</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategoryChange("equipment")}
            className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              claimType === "equipment"
                ? "border-primary bg-primary/10 text-primary shadow-xs ring-2 ring-primary/25"
                : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            }`}
          >
            <Wrench className="size-5 shrink-0" />
            <span className="text-xs font-bold">Equipment Loss</span>
          </button>
        </div>
      </div>

      {/* Claim-Type Specific Guidance Banner */}
      {claimType === "auto" && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <ShieldAlert className="size-4 shrink-0 text-amber-600" />
            <span>Auto Accident Protocol & Legal Rule</span>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
            <strong>Do not admit fault</strong> or discuss liability at the scene. Photograph all vehicle plates, insurance cards, and scene damage.
          </p>
        </div>
      )}

      {claimType === "wc" && (
        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-950 dark:text-blue-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-300">
            <ShieldAlert className="size-4 shrink-0 text-blue-600" />
            <span>Workers' Compensation Protocol</span>
          </div>
          <p className="text-[11px] leading-relaxed text-blue-900 dark:text-blue-200">
            Ensure employee is routed to the authorized occupational clinic. Document supervisor notification time, witnesses, and immediate medical response.
          </p>
        </div>
      )}

      {/* 2. Incident Details Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            2
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Incident Description & Location
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
              <Calendar className="size-3 text-muted-foreground" />
              <span>Date:</span>
            </label>
            <Input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
              <Clock className="size-3 text-muted-foreground" />
              <span>Time:</span>
            </label>
            <Input
              value={incidentTime}
              onChange={(e) => setIncidentTime(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
            <MapPin className="size-3 text-muted-foreground" />
            <span>Specific Location:</span>
          </label>
          <Input
            value={incidentLocation}
            onChange={(e) => setIncidentLocation(e.target.value)}
            className="text-xs h-10 rounded-2xl border-border/80"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Incident Summary:
            </label>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleVoiceDescription}
              className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
            >
              <Mic className="size-3" />
              <span>Voice Dictate</span>
            </Button>
          </div>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="text-xs font-medium rounded-2xl border-border/80 min-h-[72px] resize-none leading-relaxed"
            rows={2.5}
          />
        </div>

        {/* Evidence Photos Row */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/60">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <div className="flex size-7 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Camera className="size-3.5" />
            </div>
            <span>{photosCount} Evidence Photos Attached</span>
          </div>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setPhotosCount((c) => c + 1)}
            className="text-xs font-bold h-7.5 px-3 rounded-xl gap-1 border-border bg-background hover:bg-muted"
          >
            <Plus className="size-3.5" />
            <span>Add Photo</span>
          </Button>
        </div>
      </div>

      {/* 3. Mandatory Legal Affirmations */}
      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Gavel className="size-4 text-amber-700 dark:text-amber-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200">
            3. Mandatory Legal Affirmations
          </h3>
        </div>

        {/* Affirmation 1 */}
        <div
          onClick={() => setIsEMSConfirmed(!isEMSConfirmed)}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 shadow-2xs ${
            isEMSConfirmed
              ? "bg-card border-amber-500/40 ring-1 ring-amber-500/20"
              : "bg-muted/30 border-border/70 opacity-70"
          }`}
        >
          {isEMSConfirmed ? (
            <CheckSquare className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Square className="size-5 text-muted-foreground shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <p className="font-bold text-foreground leading-snug">
              I certify that emergency medical services (EMS) have been offered or dispatched if required by on-site conditions.
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              Mandatory OSHA standard protocol affirmation.
            </p>
          </div>
        </div>

        {/* Affirmation 2 */}
        <div
          onClick={() => setIsGCNotified(!isGCNotified)}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 shadow-2xs ${
            isGCNotified
              ? "bg-card border-amber-500/40 ring-1 ring-amber-500/20"
              : "bg-muted/30 border-border/70 opacity-70"
          }`}
        >
          {isGCNotified ? (
            <CheckSquare className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Square className="size-5 text-muted-foreground shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <p className="font-bold text-foreground leading-snug">
              I have notified General Contractor Site Super (Turner JV - Lead Superintendent on duty).
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              Verbal contact acknowledged via Radio Channel 4 at 07:18 AM.
            </p>
          </div>
        </div>
      </div>

      {/* Action Button: Transmit Claim Alert & Notify Management */}
      <div className="space-y-3 pt-1">
        <Button
          type="button"
          onClick={handleSubmitClaim}
          disabled={isSubmitting || !isEMSConfirmed || !isGCNotified}
          className="w-full h-12 text-xs font-black bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
        >
          <Send className="size-4" />
          <span>{isSubmitting ? "Transmitting Notice..." : "Transmit Claim Alert & Notify Management"}</span>
        </Button>

        {/* Immediate Chain of Custody Notice */}
        <div className="p-3.5 rounded-2xl bg-card border border-border/80 text-xs flex items-start gap-3 shadow-2xs">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary mt-0.5">
            <Shield className="size-4" />
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">
            <strong className="text-foreground font-bold">Immediate Chain of Custody:</strong> Automatically dispatches Priority SMS and push notifications to Dan Vance (Safety Director), Apex Corporate Risk Desk, and Liberty Mutual Claims Center.
          </p>
        </div>
      </div>
    </div>
  )
}
