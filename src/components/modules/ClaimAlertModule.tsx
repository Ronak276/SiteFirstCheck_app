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
  AlertTriangle,
  FileText,
  User,
  Phone,
  FileCheck2,
  Trash2,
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
    showToast,
    language,
  } = useApp()

  const [claimType, setClaimType] = React.useState<"auto" | "wc" | "gl" | "equipment">("wc")

  // Common Incident Metadata
  const [incidentDate, setIncidentDate] = React.useState(new Date().toISOString().split("T")[0])
  const [incidentTime, setIncidentTime] = React.useState(
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  )
  const [incidentLocation, setIncidentLocation] = React.useState(
    activeJob ? `${activeJob.name} - Work Zone / Gate 2` : "Main Work Zone"
  )
  const [description, setDescription] = React.useState("")

  // Category-Specific Dynamic State
  // 1. Workers' Comp fields
  const [injuredWorker, setInjuredWorker] = React.useState("")
  const [bodyPart, setBodyPart] = React.useState("Right Ankle / Foot")
  const [treatmentFacility, setTreatmentFacility] = React.useState(
    activeJob.urgentCare?.name || activeJob.emergencyHospital?.name || "Designated Occupational Medical Clinic"
  )
  const [facilityPhone, setFacilityPhone] = React.useState(
    activeJob.urgentCare?.phone || activeJob.emergencyHospital?.phone || "(213) 555-2825"
  )

  // 2. Auto Collision fields
  const [companyDriver, setCompanyDriver] = React.useState("")
  const [companyVehicleUnit, setCompanyVehicleUnit] = React.useState("Truck Unit #F-550 (Tag 7XY892)")
  const [policeReportNumber, setPoliceReportNumber] = React.useState("LAPD-26-881920")
  const [otherDriverName, setOtherDriverName] = React.useState("Mark Johnson (Other Driver)")
  const [otherDriverPhone, setOtherDriverPhone] = React.useState("(213) 555-9011")
  const [otherDriverInsurance, setOtherDriverInsurance] = React.useState("Travelers Policy #TRV-89104")

  // 3. General Liability fields
  const [damagedProperty, setDamagedProperty] = React.useState("Visitor Parking Perimeter Fence & Vehicle")
  const [affectedPartyName, setAffectedPartyName] = React.useState("Property Owner / GC Site Super")
  const [affectedPartyPhone, setAffectedPartyPhone] = React.useState("(213) 555-7721")

  // 4. Equipment Loss fields
  const [machineryName, setMachineryName] = React.useState("Telehandler 10K Reach Forklift")
  const [equipmentSerial, setEquipmentSerial] = React.useState("CAT-TH-9842 (Rented)")
  const [rentalVendor, setRentalVendor] = React.useState("United Rentals Yard Service (800-555-8736)")

  // Evidence Photos State (Simulated + Camera capture)
  const [photos, setPhotos] = React.useState<string[]>([
    "Scene damage perimeter overview",
    "Close-up of impacted surface/equipment",
  ])
  const [isCapturingPhoto, setIsCapturingPhoto] = React.useState(false)

  // Mandatory Affirmations
  const [isEMSConfirmed, setIsEMSConfirmed] = React.useState(true)
  const [isGCNotified, setIsGCNotified] = React.useState(true)
  const [isDisclaimerAcknowledged, setIsDisclaimerAcknowledged] = React.useState(true)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Handle Category Switching and clean state transitions
  const handleCategoryChange = (type: "auto" | "wc" | "gl" | "equipment") => {
    setClaimType(type)
    if (type === "wc") {
      setDescription(
        "Employee sustained acute ankle sprain while descending formwork access ladder. First aid evaluated on site; routed to authorized occupational health center."
      )
    } else if (type === "auto") {
      setDescription(
        "While backing into unloading stall at project entrance, Company truck grazed delivery flatbed trailer. No injuries reported; photographs and insurance exchange documented."
      )
    } else if (type === "gl") {
      setDescription(
        "Concrete splatter reached perimeter protection and parked vehicle during pump wash-out. Photographed surface; owner contact gathered."
      )
    } else if (type === "equipment") {
      setDescription(
        "Rented telehandler hydraulic hose fitting failed in staging yard. Fluid containment kit deployed immediately; machine locked out and tagged out of service."
      )
    }
  }

  // Pre-seed default description on initial load
  React.useEffect(() => {
    handleCategoryChange("wc")
  }, [])

  const handleVoiceDescription = () => {
    openVoiceModal("Claim Incident Summary", (transcript) => {
      setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript))
    })
  }

  const handleAddPhoto = () => {
    const photoNumber = photos.length + 1
    setPhotos((prev) => [...prev, `Incident evidence photo #${photoNumber}`])
    showToast("Photo Added", `Evidence photo #${photoNumber} logged for claim packet`, "info")
  }

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmitClaim = async () => {
    if (!isEMSConfirmed || !isGCNotified || !isDisclaimerAcknowledged) {
      showToast("Required Affirmations", "Please acknowledge all safety certifications and the broker disclaimer.", "warning")
      return
    }

    if (!incidentLocation.trim()) {
      showToast("Location Required", "Please specify the exact incident location on site.", "warning")
      return
    }

    if (!description.trim() || description.trim().length < 15) {
      showToast("Required Description", "Please provide a factual incident summary (at least 15 characters).", "warning")
      return
    }

    setIsSubmitting(true)

    // Build category-specific data payload
    let categoryData: Record<string, any> = {}
    if (claimType === "wc") {
      categoryData = {
        injuredWorker: injuredWorker || (crew[0]?.name || "Field Team Member"),
        bodyPart,
        clinic: treatmentFacility,
        clinicPhone: facilityPhone,
      }
    } else if (claimType === "auto") {
      categoryData = {
        companyDriver: companyDriver || "Company Assigned Driver",
        companyVehicle: companyVehicleUnit,
        policeReportNumber,
        otherDriver: {
          name: otherDriverName,
          phone: otherDriverPhone,
          insurance: otherDriverInsurance,
        },
      }
    } else if (claimType === "gl") {
      categoryData = {
        damagedProperty,
        affectedParty: {
          name: affectedPartyName,
          phone: affectedPartyPhone,
        },
      }
    } else {
      categoryData = {
        machineryName,
        equipmentSerial,
        rentalVendor,
      }
    }

    try {
      await addSubmission({
        moduleType: "claim_alert",
        title: `NOTICE OF CLAIM ALERT: ${claimType.toUpperCase()} - ${activeJob.name}`,
        data: {
          claimType,
          incidentDate,
          incidentTime,
          location: incidentLocation,
          description: description.trim(),
          ...categoryData,
          photosCount: photos.length,
          photosList: photos,
          mandatoryAffirmations: {
            emsOffered: isEMSConfirmed,
            gcNotified: isGCNotified,
            gcContactName: activeJob.gcContact || activeJob.superintendent || "GC Superintendent",
            brokerDisclaimerAccepted: isDisclaimerAcknowledged,
          },
          dispatchedRecipients: [
            brokerEmail || "claims@reliableriskmgmt.com",
            bossEmail,
            "claims-hotline@reliableriskmgmt.com",
          ],
        },
        recipients: [
          brokerEmail || "claims@reliableriskmgmt.com",
          bossEmail,
          "claims-hotline@reliableriskmgmt.com",
        ],
      })

      showToast(
        "Claim Alert Transmitted",
        `Emergency notice dispatched to Company Boss and Admin Triage Queue for ${activeJob.name}`,
        "success"
      )

      closeModule()
    } catch (err: any) {
      console.error("[ClaimAlertModule] Submission error:", err)
      showToast("Submission Error", err?.message || "Failed to transmit claim alert", "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-20">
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
        <span className="text-[11px] font-mono text-muted-foreground tracking-wider uppercase font-semibold">
          MOD-CLM-01
        </span>
      </div>

      {/* Screen Title Banner with Active Job Context */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-card p-3.5 sm:p-4 text-foreground shadow-2xs border border-rose-500/30 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5">
              <ShieldAlert className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-rose-600 text-white text-[9.5px] font-bold px-2 py-0.5 shadow-2xs shrink-0">
                  Immediate Notice (FNOL)
                </Badge>
                <span className="text-[10.5px] font-mono text-muted-foreground font-semibold">
                  Job #{activeJob.jobNumber || "SITE"}
                </span>
              </div>
              <h2 className="text-base font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Aviso de Reclamo / Siniestro" : "Notice of Claim Alert"}
              </h2>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed line-clamp-2">
                Immediate incident reporting & evidence broadcast to Management and Admin Claims Triage.
              </p>
            </div>
          </div>
        </div>

        {/* Inherited Jobsite Context Pill (Select Today's Job Once) */}
        <div className="p-2.5 rounded-xl bg-background/80 border border-rose-500/20 text-xs flex items-center justify-between text-muted-foreground gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground truncate">
            <Building className="size-3.5 text-rose-600 shrink-0" />
            <span className="truncate">{activeJob.name}</span>
          </span>
          <span className="text-[10px] font-mono text-muted-foreground shrink-0">
            GC: {activeJob.gcCompany || "General Contractor"}
          </span>
        </div>
      </div>

      {/* 1. Category Selector */}
      <div className="rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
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
      {claimType === "wc" && (
        <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-950 dark:text-blue-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-300">
            <ShieldAlert className="size-4 shrink-0 text-blue-600" />
            <span>Workers' Compensation Protocol & Clinic Routing</span>
          </div>
          <p className="text-[11px] leading-relaxed text-blue-900 dark:text-blue-200">
            Immediately route injured worker to the project-approved occupational clinic below. Document supervisor notification time and witnessed circumstances.
          </p>
        </div>
      )}

      {claimType === "auto" && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <ShieldAlert className="size-4 shrink-0 text-amber-600" />
            <span>Auto Accident Legal Rule: Do Not Admit Fault</span>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
            <strong>Do not admit fault</strong> or negotiate liability at the scene. Photograph all vehicle tags, driver licenses, and exchange insurance cards.
          </p>
        </div>
      )}

      {claimType === "gl" && (
        <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-3.5 text-xs text-purple-950 dark:text-purple-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-purple-900 dark:text-purple-300">
            <ShieldAlert className="size-4 shrink-0 text-purple-600" />
            <span>General Liability Third-Party Protocol</span>
          </div>
          <p className="text-[11px] leading-relaxed text-purple-900 dark:text-purple-200">
            Isolate damaged area immediately. Photograph physical boundaries and avoid making oral settlement promises to the property owner or GC.
          </p>
        </div>
      )}

      {claimType === "equipment" && (
        <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-3.5 text-xs text-orange-950 dark:text-orange-200 space-y-1">
          <div className="flex items-center gap-2 font-bold text-orange-900 dark:text-orange-300">
            <ShieldAlert className="size-4 shrink-0 text-orange-600" />
            <span>Equipment Lock-Out / Tag-Out Standard</span>
          </div>
          <p className="text-[11px] leading-relaxed text-orange-900 dark:text-orange-200">
            Tag out equipment immediately to prevent further damage. Preserve hour meter reading, fluid spills, and rental agreement inspection records.
          </p>
        </div>
      )}

      {/* 2. Incident Description & Location Card */}
      <div className="rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 shadow-xs space-y-3.5">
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
              className="text-xs h-10 rounded-xl border-border/80"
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
              className="text-xs h-10 rounded-xl border-border/80"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
            <MapPin className="size-3 text-muted-foreground" />
            <span>Specific Jobsite Location / Area:</span>
          </label>
          <Input
            value={incidentLocation}
            maxLength={120}
            onChange={(e) => setIncidentLocation(e.target.value)}
            placeholder="e.g. South Gate entrance, 3rd floor deck"
            className="text-xs h-10 rounded-xl border-border/80"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Incident Summary & Factual Narrative:
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground font-mono">
                {description.length}/800
              </span>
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
          </div>
          <Textarea
            value={description}
            maxLength={800}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what occurred, who was present, and what emergency containment actions were taken..."
            className="text-xs font-medium rounded-xl border-border/80 min-h-[76px] resize-none leading-relaxed"
            rows={3}
          />
        </div>

        {/* Evidence Photos Row */}
        <div className="space-y-2 pt-1 border-t border-border/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Camera className="size-4 text-primary" />
              <span>Evidence Photos ({photos.length} Captured)</span>
            </div>
            <Button
              size="xs"
              variant="outline"
              onClick={handleAddPhoto}
              className="text-xs font-bold h-7.5 px-2.5 rounded-xl gap-1 border-border bg-background hover:bg-muted"
            >
              <Plus className="size-3.5" />
              <span>Add Photo</span>
            </Button>
          </div>

          <div className="space-y-1.5">
            {photos.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60 text-xs"
              >
                <span className="truncate text-[11px] font-medium text-foreground">{item}</span>
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(idx)}
                  className="text-muted-foreground hover:text-red-500 cursor-pointer p-1"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. DYNAMIC CATEGORY-SPECIFIC DETAILS (Fixes Bug: Auto details do not show for Workers' Comp) */}
      <div className="rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            3
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            {claimType === "wc" && "Workers' Compensation & Medical Clinic Details"}
            {claimType === "auto" && "Vehicle & Opposite Party Information"}
            {claimType === "gl" && "Damaged Property & Third-Party Owner Details"}
            {claimType === "equipment" && "Machinery & Rental Vendor Tag-Out Details"}
          </h3>
        </div>

        {/* WORKERS' COMP FIELDS */}
        {claimType === "wc" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                <User className="size-3.5 text-primary" /> Injured Worker / Employee Name *
              </label>
              <Input
                value={injuredWorker}
                onChange={(e) => setInjuredWorker(e.target.value)}
                placeholder="e.g. Carlos Rodriguez (Journeyman Carpenter)"
                className="text-xs h-10 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Body Part / Nature of Injury *
                </label>
                <Input
                  value={bodyPart}
                  onChange={(e) => setBodyPart(e.target.value)}
                  placeholder="e.g. Left Wrist laceration, Back strain"
                  className="text-xs h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <Phone className="size-3 text-muted-foreground" /> Clinic Contact Phone
                </label>
                <Input
                  value={facilityPhone}
                  onChange={(e) => setFacilityPhone(e.target.value)}
                  placeholder="(213) 555-2825"
                  className="text-xs h-10 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Authorized Occupational Clinic or Hospital *
              </label>
              <Input
                value={treatmentFacility}
                onChange={(e) => setTreatmentFacility(e.target.value)}
                placeholder="Clinic name and street address"
                className="text-xs h-10 rounded-xl"
              />
            </div>
          </div>
        )}

        {/* AUTO COLLISION FIELDS */}
        {claimType === "auto" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Company Driver Name *
                </label>
                <Input
                  value={companyDriver}
                  onChange={(e) => setCompanyDriver(e.target.value)}
                  placeholder="e.g. Miguel Alvarez"
                  className="text-xs h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Company Vehicle Unit # *
                </label>
                <Input
                  value={companyVehicleUnit}
                  onChange={(e) => setCompanyVehicleUnit(e.target.value)}
                  placeholder="e.g. Ford F-550 Unit #24"
                  className="text-xs h-10 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                <FileText className="size-3.5 text-primary" /> Police Report # (If Officer on Scene)
              </label>
              <Input
                value={policeReportNumber}
                onChange={(e) => setPoliceReportNumber(e.target.value)}
                placeholder="e.g. LAPD-26-881920"
                className="text-xs h-10 rounded-xl font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Other Driver Full Name
                </label>
                <Input
                  value={otherDriverName}
                  onChange={(e) => setOtherDriverName(e.target.value)}
                  placeholder="e.g. Mark Johnson"
                  className="text-xs h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Other Driver Phone & Insurance Policy
                </label>
                <Input
                  value={otherDriverInsurance}
                  onChange={(e) => setOtherDriverInsurance(e.target.value)}
                  placeholder="e.g. State Farm #SF-99120"
                  className="text-xs h-10 rounded-xl font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* GENERAL LIABILITY FIELDS */}
        {claimType === "gl" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Damaged Property / Structure Description *
              </label>
              <Input
                value={damagedProperty}
                onChange={(e) => setDamagedProperty(e.target.value)}
                placeholder="e.g. Adjacent glass curtain wall, asphalt trench collapse"
                className="text-xs h-10 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Affected Property Owner / Representative
                </label>
                <Input
                  value={affectedPartyName}
                  onChange={(e) => setAffectedPartyName(e.target.value)}
                  placeholder="e.g. Sunset Medical Properties Mgr"
                  className="text-xs h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Contact Phone / Email
                </label>
                <Input
                  value={affectedPartyPhone}
                  onChange={(e) => setAffectedPartyPhone(e.target.value)}
                  placeholder="(213) 555-7721"
                  className="text-xs h-10 rounded-xl font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* EQUIPMENT LOSS FIELDS */}
        {claimType === "equipment" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Machinery / Equipment Name *
                </label>
                <Input
                  value={machineryName}
                  onChange={(e) => setMachineryName(e.target.value)}
                  placeholder="e.g. Telehandler Forklift, Scissor Lift"
                  className="text-xs h-10 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Serial # / Asset Unit #
                </label>
                <Input
                  value={equipmentSerial}
                  onChange={(e) => setEquipmentSerial(e.target.value)}
                  placeholder="e.g. CAT-TH-9842"
                  className="text-xs h-10 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Rental Vendor / Service Contact
              </label>
              <Input
                value={rentalVendor}
                onChange={(e) => setRentalVendor(e.target.value)}
                placeholder="e.g. Sunbelt Rentals Yard (800-555-8736)"
                className="text-xs h-10 rounded-xl"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4. Mandatory Safety & Legal Affirmations */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Gavel className="size-4 text-amber-700 dark:text-amber-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200">
            4. Mandatory Legal Affirmations
          </h3>
        </div>

        {/* Affirmation 1: EMS Offered */}
        <div
          onClick={() => setIsEMSConfirmed(!isEMSConfirmed)}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 shadow-2xs ${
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
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-foreground leading-snug">
              I certify that Emergency Medical Services (EMS) / clinic triage was offered or dispatched.
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              Mandatory Cal/OSHA first aid & occupational health standard protocol affirmation.
            </p>
          </div>
        </div>

        {/* Affirmation 2: GC Notified */}
        <div
          onClick={() => setIsGCNotified(!isGCNotified)}
          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 shadow-2xs ${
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
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-foreground leading-snug">
              I have formally notified General Contractor Project Supervision ({activeJob.gcContact || "GC Lead Superintendent"}).
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              Verbal notification registered for {activeJob.name}.
            </p>
          </div>
        </div>
      </div>

      {/* 5. MANDATORY BROKER / ADMIN ADVISORY DISCLAIMER (Required in V1 Brief) */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3.5 space-y-2 shadow-2xs">
        <div className="flex items-center gap-2">
          <Shield className="size-4 text-primary shrink-0" />
          <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Notice of Claim Advisory &amp; Broker Disclaimer
          </h4>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Submission of this alert through the Service Safety platform serves as an <strong>immediate advisory notification</strong> to company management and the Reliable Risk Management claims triage desk. 
          It preserves critical time-stamped evidence and triggers emergency triage; however, it <strong>does not constitute formal carrier policy binding or claim settlement</strong> until officially adjudicated with the underwriting insurance carrier.
        </p>

        <label className="flex items-center gap-2 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={isDisclaimerAcknowledged}
            onChange={(e) => setIsDisclaimerAcknowledged(e.target.checked)}
            className="rounded size-4 text-primary accent-primary cursor-pointer shrink-0"
          />
          <span className="text-[11px] font-bold text-foreground">
            I understand and accept this initial reporting disclaimer.
          </span>
        </label>
      </div>

      {/* Action Button: Transmit Claim Alert */}
      <div className="space-y-3 pt-1">
        <Button
          type="button"
          onClick={handleSubmitClaim}
          disabled={isSubmitting || !isEMSConfirmed || !isGCNotified || !isDisclaimerAcknowledged}
          className="w-full h-12 text-sm font-black bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
        >
          {isSubmitting ? (
            <span>Transmitting Claim Notice to Triage...</span>
          ) : (
            <>
              <Send className="size-4" />
              <span>Transmit Claim Alert &amp; Notify Management</span>
            </>
          )}
        </Button>

        {/* Chain of Custody Footer */}
        <div className="p-3 rounded-2xl bg-card border border-border/80 text-xs flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <FileCheck2 className="size-3.5 text-rose-600 shrink-0" />
            Priority Broadcast: Boss Email, Broker Desk &amp; Underwriter Queue
          </span>
          <span className="text-[10px] font-mono font-bold text-foreground shrink-0">INSTANT DISPATCH</span>
        </div>
      </div>
    </div>
  )
}

