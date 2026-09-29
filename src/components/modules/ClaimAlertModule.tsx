import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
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
} from "lucide-react"

export function ClaimAlertModule() {
  const {
    closeModule,
    activeJob,
    crew,
    foremanName,
    companyName,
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
  const [injuriesReported, setInjuriesReported] = React.useState("No")
  const [policeReportNumber, setPoliceReportNumber] = React.useState("LAPD-26-881920")
  const [otherPartyName, setOtherPartyName] = React.useState("Mark Johnson (Driver)")
  const [otherPartyPhone, setOtherPartyPhone] = React.useState("(213) 555-9011")
  const [otherPartyInsurance, setOtherPartyInsurance] = React.useState("Travelers Policy #TRV-89104")
  const [injuredEmployee, setInjuredEmployee] = React.useState("")
  const [medicalFacility, setMedicalFacility] = React.useState(activeJob.emergencyHospital.name)
  const [photosCount, setPhotosCount] = React.useState(2)
  const [disclaimerAccepted, setDisclaimerAccepted] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleVoiceDescription = () => {
    openVoiceModal("Claim Incident Summary", (transcript) => {
      setDescription(transcript)
    })
  }

  const handleSubmitClaim = async () => {
    if (!disclaimerAccepted) return
    setIsSubmitting(true)

    await addSubmission({
      moduleType: "claim_alert",
      title: `PRIORITY CLAIM NOTICE: ${claimType.toUpperCase()} Incident at ${activeJob.name}`,
      data: {
        claimType,
        incidentDate,
        incidentTime,
        location: incidentLocation,
        description,
        injuriesReported,
        policeReportNumber,
        otherParty: {
          name: otherPartyName,
          phone: otherPartyPhone,
          insurance: otherPartyInsurance,
        },
        injuredEmployee: claimType === "wc" ? injuredEmployee : undefined,
        medicalFacility: claimType === "wc" ? medicalFacility : undefined,
        disclaimerAcknowledged: true,
        highPrioritySMSDispatched: true,
      },
      recipients: [brokerEmail, bossEmail, "claims-hotline@reliableriskmgmt.com"],
    })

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
            {language === "es" ? "Aviso de Reclamo / Siniestro" : "Notice of Claim Alert"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Broker & Management Emergency Notification
          </p>
        </div>

        <Badge variant="destructive" className="text-[10px] bg-rose-600 text-white animate-pulse">
          High Priority
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        {/* MANDATORY LEGAL DISCLAIMER BANNER (As specified in brief) */}
        <Alert variant="warning" className="border-amber-500/40 bg-amber-500/10">
          <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-xs font-bold text-amber-900 dark:text-amber-200">
            IMPORTANT INSURANCE NOTICE:
          </AlertTitle>
          <AlertDescription className="text-[11px] text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
            This submission directly notifies your insurance broker (Reliable Risk Management) and company leadership to initiate emergency support. <strong>This submission does not itself constitute direct formal notice to the insurance carrier.</strong>
          </AlertDescription>
        </Alert>

        {/* Claim Type Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Select Incident / Claim Category:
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
              <span>Commercial Auto</span>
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

        {/* Claim Type Specific Guidance Checklist */}
        {claimType === "auto" && (
          <div className="rounded-2xl border border-border bg-card p-3.5 text-xs space-y-2">
            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-primary">
              <Car className="size-4" />
              Auto Collision Field Action Protocol:
            </h4>
            <ul className="text-[11px] text-muted-foreground space-y-1 list-disc list-inside">
              <li>Call 911 if medical assistance is required immediately.</li>
              <li><strong>Do NOT admit fault</strong> or make settlement promises at the scene.</li>
              <li>Photograph all 4 corners of vehicles, license plates, and road markings.</li>
              <li>Obtain responding police officer badge # and report number.</li>
            </ul>
          </div>
        )}

        {claimType === "wc" && (
          <div className="rounded-2xl border border-border bg-card p-3.5 text-xs space-y-2">
            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-primary">
              <UserX className="size-4" />
              Workers' Compensation First Response:
            </h4>
            <ul className="text-[11px] text-muted-foreground space-y-1 list-disc list-inside">
              <li>Direct injured worker to designated occupational clinic: <strong>{activeJob.urgentCare.name}</strong>.</li>
              <li>Provide DWC-1 claim form within 24 hours.</li>
              <li>Document exact body parts affected and witness statements.</li>
            </ul>
          </div>
        )}

        {/* Incident Time & Location Details */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Incident Time, Location & Narrative
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Date of Incident:
                </label>
                <Input
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Approximate Time:
                </label>
                <Input
                  value={incidentTime}
                  onChange={(e) => setIncidentTime(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Specific Location on Jobsite:
              </label>
              <Input
                value={incidentLocation}
                onChange={(e) => setIncidentLocation(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Brief Summary of Incident:
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleVoiceDescription}
                  className="h-5 text-[10px] text-primary gap-1"
                >
                  <Mic className="size-2.5" />
                  Voice Dictate
                </Button>
              </div>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-xs"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Claim Type Specific Fields */}
        {claimType === "auto" && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
                Other Party & Vehicle Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Other Driver Name:
                  </label>
                  <Input
                    value={otherPartyName}
                    onChange={(e) => setOtherPartyName(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Other Driver Phone:
                  </label>
                  <Input
                    value={otherPartyPhone}
                    onChange={(e) => setOtherPartyPhone(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Other Insurance Carrier & Policy:
                  </label>
                  <Input
                    value={otherPartyInsurance}
                    onChange={(e) => setOtherPartyInsurance(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Police Report #:
                  </label>
                  <Input
                    value={policeReportNumber}
                    onChange={(e) => setPoliceReportNumber(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {claimType === "wc" && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
                Injured Worker & Medical Facility
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-xs">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Select Injured Worker:
                </label>
                <select
                  value={injuredEmployee}
                  onChange={(e) => setInjuredEmployee(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs"
                >
                  <option value="">Select worker from active crew...</option>
                  {crew.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name} ({w.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Treating Medical Center / Clinic:
                </label>
                <Input
                  value={medicalFacility}
                  onChange={(e) => setMedicalFacility(e.target.value)}
                  className="text-xs"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Photos & Evidence */}
        <div className="rounded-2xl border border-border bg-card p-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Camera className="size-4 text-primary" />
            <span className="font-semibold">{photosCount} Scene Photos Attached</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setPhotosCount((c) => c + 1)}
            className="text-xs"
          >
            + Add Another Photo
          </Button>
        </div>

        {/* Mandatory Disclaimer Checkbox */}
        <div
          onClick={() => setDisclaimerAccepted(!disclaimerAccepted)}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
            disclaimerAccepted
              ? "border-emerald-500/50 bg-emerald-500/5 shadow-xs"
              : "border-border bg-muted/20 hover:bg-muted/40"
          }`}
        >
          <div
            className={`flex size-5 shrink-0 items-center justify-center rounded-md border mt-0.5 ${
              disclaimerAccepted
                ? "bg-emerald-600 text-white border-emerald-600"
                : "border-muted-foreground"
            }`}
          >
            {disclaimerAccepted && <CheckCircle2 className="size-3.5" />}
          </div>
          <p className="text-[11px] text-foreground leading-relaxed">
            <strong>Mandatory Acknowledgment:</strong> I confirm that I have reviewed the facts above and understand this triggers a high-priority notice to our company safety director and insurance risk manager.
          </p>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmitClaim}
            disabled={isSubmitting || !disclaimerAccepted}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11 bg-rose-600 hover:bg-rose-700 text-white"
          >
            <Bell className="size-4 animate-bounce" />
            Trigger Emergency Claim Notice & SMS Alert
          </Button>
        </div>
      </div>
    </div>
  )
}
