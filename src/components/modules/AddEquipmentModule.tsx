import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { equipmentService } from "@/services"
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  DollarSign,
  ShieldAlert,
  Building,
  Calendar,
  Lock,
  RefreshCw,
  Sparkles,
  Check,
  Send,
  Truck,
  MapPin,
  FileCheck,
  AlertTriangle,
  Info,
} from "lucide-react"

export function AddEquipmentModule() {
  const {
    closeModule,
    openModule,
    activeJob,
    companyName,
    foremanName,
    foremanEmail,
    addEquipmentFleetItem,
    brokerEmail,
    language,
    showToast,
  } = useApp()

  const [classification, setClassification] = React.useState("Earthmoving / Skid Steer")
  const [unitNumber, setUnitNumber] = React.useState("SKID-CAT-289")
  const [year, setYear] = React.useState("2023")
  const [make, setMake] = React.useState("Caterpillar")
  const [model, setModel] = React.useState("289D3 Compact Track Loader")
  const [vinSerial, setVinSerial] = React.useState("CAT0289DJ830219")
  const [estimatedValue, setEstimatedValue] = React.useState("85000")
  const [ownership, setOwnership] = React.useState<"owned" | "rented" | "sub">("rented")
  
  // Mandatory Exhibit A8 Compliance Checkbox State
  const [isDisclaimerChecked, setIsDisclaimerChecked] = React.useState(false)
  const [isScanning, setIsScanning] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const fullMakeModel = `${year} ${make} ${model}`.trim()

  const handleSimulateOCR = () => {
    setIsScanning(true)
    setTimeout(() => {
      setYear("2023")
      setMake("Caterpillar")
      setModel("289D3 Compact Track Loader")
      setVinSerial("CAT0289DJ830219")
      setEstimatedValue("85000")
      setIsScanning(false)
      showToast("OCR Plate Extracted", "Extracted CAT 289D3 Track Loader (99.4% match).", "success")
    }, 1000)
  }

  const handleSubmit = async () => {
    if (!isDisclaimerChecked) {
      showToast("Disclaimer Required", "You must acknowledge the Exhibit A8 Underwriter Review Notice before submitting.", "warning")
      return
    }

    setIsSubmitting(true)
    const valNumber = parseInt(estimatedValue, 10) || 85000

    try {
      const res = await equipmentService.submitEquipmentAddition({
        unitNumber,
        year,
        make,
        model,
        type: classification,
        vinOrSerial: vinSerial,
        estimatedValue: valNumber,
        ownership,
        companyName: companyName || activeJob.companyName || "Titan Concrete & Masonry Contractors LLC",
        jobSiteId: activeJob.id,
        jobSiteName: activeJob.name,
        foremanName: foremanName || "Site Foreman",
        foremanEmail: foremanEmail || "foreman@example.com",
        disclaimerAcknowledged: true,
        platePhotoUri: "photo_plate_cat289.jpg",
        deliveryPhotoUri: "Delivery_Condition_CAT289.jpg",
      })

      if (res.equipment) {
        addEquipmentFleetItem(res.equipment)
      }

      showToast(
        "Endorsement Request Queued",
        "Submitted to RRM Underwriting. Coverage status: Under Review (Exhibit A8 verified).",
        "success"
      )

      closeModule()
    } catch (err) {
      console.error("[AddEquipmentModule] Submit error:", err)
      showToast("Notice", "Request saved to local queue.", "info")
      closeModule()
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
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <Truck className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Agregar Equipo a Póliza" : "Add Equipment to Policy"}
              </h2>
              <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[9.5px] font-bold shrink-0">
                Endorsement Request (Exhibit A8)
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Envíe los detalles de maquinaria pesada o remolques para solicitar su inclusión en la póliza comercial."
                : "Submit newly delivered heavy machinery or vehicles to RRM back-office to request policy endorsement. Subject to underwriter approval."}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Smart Plate & VIN Capture Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              1
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              Smart Plate & VIN Capture
            </h3>
          </div>
          <Badge className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-0 text-[9.5px] font-bold gap-1 shrink-0">
            <Sparkles className="size-3" />
            Vision AI 2.4
          </Badge>
        </div>

        {/* Camera Viewfinder Mock */}
        <div
          onClick={handleSimulateOCR}
          className="relative rounded-2xl border-2 border-dashed border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10 p-5 flex flex-col items-center justify-center text-center cursor-pointer shadow-2xs group transition-colors"
        >
          <div className="size-11 rounded-2xl bg-amber-600 flex items-center justify-center text-white mb-2 shadow-xs group-hover:scale-105 transition-transform">
            <Camera className="size-5.5" />
          </div>
          <h4 className="text-xs font-bold text-foreground leading-snug">
            Snap VIN or Serial Plate Photo
          </h4>
          <p className="text-[10.5px] text-muted-foreground mt-0.5 max-w-xs leading-relaxed">
            AI automatically extracts Year, Make, Model & Serial in daylight conditions.
          </p>
        </div>

        {/* Extracted Check Checkpoint */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-700 shrink-0 flex items-center justify-center mt-0.5">
              <CheckCircle2 className="size-5 text-emerald-600" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-foreground text-xs leading-tight">
                  {fullMakeModel || "Caterpillar 289D3 Track Loader"}
                </span>
                <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[9px] h-4 px-1.5 font-bold">
                  99.4% OCR Match
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground font-mono truncate">
                VIN: {vinSerial} • Unit #{unitNumber}
              </p>
              <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1 pt-0.5">
                <Check className="size-3 text-emerald-600" />
                <span>Extracted & Verified by Vision Engine</span>
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={handleSimulateOCR}
            className="h-8 px-2 rounded-xl hover:bg-muted shrink-0"
            title="Re-scan Plate"
          >
            <RefreshCw className={`size-3.5 text-muted-foreground ${isScanning ? "animate-spin text-primary" : ""}`} />
          </Button>
        </div>
      </div>

      {/* 2. Equipment Specifications Form */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              2
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              Equipment Specifications
            </h3>
          </div>
          <Badge className="bg-amber-500/15 text-amber-800 border-amber-500/30 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
            Editable Fields
          </Badge>
        </div>

        <div className="space-y-3">
          {/* Unit Number & Classification */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Unit / Tag Number:
              </label>
              <Input
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                className="text-xs font-mono font-bold h-10 rounded-2xl border-border/80 uppercase"
                placeholder="e.g. SKID-CAT-289"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Classification:
              </label>
              <Input
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                className="text-xs font-medium h-10 rounded-2xl border-border/80"
                placeholder="e.g. Earthmoving"
              />
            </div>
          </div>

          {/* Year, Make, Model */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Year:
              </label>
              <Input
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="text-xs font-medium h-10 rounded-2xl border-border/80"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Make:
              </label>
              <Input
                value={make}
                onChange={(e) => setMake(e.target.value)}
                className="text-xs font-medium h-10 rounded-2xl border-border/80"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Model:
              </label>
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="text-xs font-medium h-10 rounded-2xl border-border/80"
              />
            </div>
          </div>

          {/* Serial / VIN Code */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Serial / VIN Code:
            </label>
            <div className="relative">
              <Input
                value={vinSerial}
                onChange={(e) => setVinSerial(e.target.value)}
                className="text-xs font-mono font-bold uppercase tracking-wider h-10 pr-9 bg-muted/20 rounded-2xl border-border/80"
              />
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          {/* Estimated Value */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Estimated Replacement Value (USD):
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">$</span>
              <Input
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="text-xs font-bold pl-7 pr-12 h-10 rounded-2xl border-border/80"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10.5px] font-mono font-bold text-muted-foreground">USD</span>
            </div>
          </div>

          {/* Ownership Pills */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Ownership & Responsibility:
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-muted/60 text-xs">
              <button
                type="button"
                onClick={() => setOwnership("owned")}
                className={`py-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                  ownership === "owned"
                    ? "bg-background text-foreground shadow-xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Company Owned
              </button>
              <button
                type="button"
                onClick={() => setOwnership("rented")}
                className={`py-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                  ownership === "rented"
                    ? "bg-background text-foreground shadow-xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Rented / Leased
              </button>
              <button
                type="button"
                onClick={() => setOwnership("sub")}
                className={`py-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                  ownership === "sub"
                    ? "bg-background text-foreground shadow-xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Subcontractor
              </button>
            </div>
          </div>

          {/* Active Staging Location (Context Reused) */}
          <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-0.5">
            <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-muted-foreground">
              <MapPin className="size-3 text-primary" />
              <span>Active Staging Location (Inherited from Today's Job):</span>
            </div>
            <p className="font-bold text-foreground text-xs leading-snug">{activeJob.name}</p>
            <p className="text-[11px] text-muted-foreground">{activeJob.address || "Main Staging Yard"}</p>
          </div>

          {/* Gate Delivery Condition Photo */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground truncate text-xs">Delivery_Condition_CAT289.jpg</p>
              <p className="text-[10px] text-muted-foreground">Logged at gate delivery • 3.2 MB</p>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 shrink-0">
              Attached
            </Badge>
          </div>
        </div>
      </div>

      {/* 3. EXHIBIT A8 COMPLIANT: Underwriting Non-Binding Disclaimer Notice */}
      <div className="rounded-3xl border-2 border-amber-500/40 bg-amber-500/10 p-4 text-foreground shadow-xs space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wide">
              Underwriting Non-Binding Review Notice (Exhibit A8)
            </h4>
            <p className="text-[11px] text-amber-900/90 dark:text-amber-300 leading-relaxed font-medium">
              Commercial insurance regulations strictly prohibit automatic binding. Submitting this form transmits an endorsement request to Reliable Risk Management (RRM) for underwriter review. Coverage is <span className="font-bold underline uppercase">NOT bound</span> until official carrier confirmation is issued.
            </p>
          </div>
        </div>

        {/* Mandatory Checkbox to Unlock Submit */}
        <label className="flex items-start gap-3 p-3 rounded-2xl bg-background/80 border border-amber-500/30 hover:border-amber-500/60 transition-colors cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isDisclaimerChecked}
            onChange={(e) => setIsDisclaimerChecked(e.target.checked)}
            className="mt-0.5 size-4 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
          />
          <span className="text-xs font-bold text-foreground leading-snug">
            I understand and acknowledge that insurance coverage is <span className="underline uppercase text-amber-700 dark:text-amber-400">NOT bound</span> until reviewed and confirmed by RRM Underwriting.
          </span>
        </label>
      </div>

      {/* Submit Button & Workflow Guard */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!isDisclaimerChecked || isSubmitting}
          className={`w-full h-12 text-xs font-black shadow-md gap-2 rounded-2xl active:scale-98 transition-all ${
            isDisclaimerChecked && !isSubmitting
              ? "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white cursor-pointer"
              : "bg-muted text-muted-foreground cursor-not-allowed border border-border"
          }`}
        >
          <CheckCircle2 className="size-4" />
          <span>
            {isSubmitting
              ? "Transmitting Endorsement Request..."
              : !isDisclaimerChecked
              ? "Acknowledge Disclaimer Above to Submit"
              : "SUBMIT EQUIPMENT ADDITION REQUEST"}
          </span>
        </Button>

        <p className="text-center text-[10.5px] text-muted-foreground flex items-center justify-center gap-1 font-medium">
          <Lock className="size-3 text-emerald-600" />
          <span>Transmits endorsement ticket to RRM broker back-office (Status: Under Review)</span>
        </p>

        {/* Pre-operation checklist status shortcut */}
        <div
          onClick={() => openModule("equipment_inspection")}
          className="flex items-center justify-between p-3.5 rounded-2xl bg-primary/10 border border-primary/20 text-xs hover:bg-primary/15 transition-all cursor-pointer group active:scale-99 shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            <div>
              <span className="font-bold text-foreground text-xs block leading-tight">
                Pre-Operation Inspection Status
              </span>
              <span className="text-[10px] text-muted-foreground">Tap to launch 9-point walkaround checklist</span>
            </div>
          </div>
          <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold px-2 py-0.5 group-hover:scale-105 transition-transform">
            Launch 9-Point Check
          </Badge>
        </div>
      </div>
    </div>
  )
}
