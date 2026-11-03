import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  DollarSign,
  ShieldCheck,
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
  Zap,
} from "lucide-react"

export function AddEquipmentModule() {
  const {
    closeModule,
    openModule,
    activeJob,
    addEquipmentFleetItem,
    brokerEmail,
    addSubmission,
    language,
    showToast,
  } = useApp()

  const [classification, setClassification] = React.useState("Earthmoving / Skid Steer")
  const [makeModel, setMakeModel] = React.useState("2023 Caterpillar 289D3 Compact Track Loader")
  const [vinSerial, setVinSerial] = React.useState("CAT0289DJ830219")
  const [estimatedValue, setEstimatedValue] = React.useState("85000")
  const [ownership, setOwnership] = React.useState<"owned" | "rented" | "sub">("rented")
  const [isScanning, setIsScanning] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSimulateOCR = () => {
    setIsScanning(true)
    setTimeout(() => {
      setVinSerial("CAT0289DJ830219")
      setMakeModel("2023 Caterpillar 289D3 Compact Track Loader")
      setEstimatedValue("85000")
      setIsScanning(false)
      showToast("OCR Plate Extracted", "Extracted CAT 289D3 Track Loader (99.4% match).", "success")
    }, 1000)
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    const valNumber = parseInt(estimatedValue, 10) || 85000

    addEquipmentFleetItem({
      unitNumber: "SKID-CAT-289",
      year: "2023",
      make: "Caterpillar",
      model: "289D3 Compact Track",
      type: classification,
      vinOrSerial: vinSerial,
      estimatedValue: valNumber,
      status: "active",
    })

    await addSubmission({
      moduleType: "add_equipment",
      title: `Equipment Policy Addition: ${makeModel} (VIN: ${vinSerial})`,
      data: {
        classification,
        makeModel,
        vinSerial,
        estimatedValue: valNumber,
        ownership,
        location: `${activeJob.name} (Deck B North Concrete Staging Yard)`,
        floaterCertNumber: "#FL-8841-CAT",
      },
      recipients: [brokerEmail],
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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-card p-4 text-foreground shadow-2xs border border-emerald-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5">
            <Truck className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Agregar Equipo a Póliza" : "Add Equipment to Policy"}
              </h2>
              <Badge className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-[9.5px] font-bold shrink-0">
                Endorsement Request
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Envíe los detalles de maquinaria pesada o remolques para solicitar su inclusión en la póliza comercial."
                : "Submit newly delivered heavy equipment, boom trucks, or trailers to risk management back-office to request policy endorsement."}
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
                  Caterpillar 289D3 Track Loader
                </span>
                <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[9px] h-4 px-1.5 font-bold">
                  99.4% OCR
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground font-mono truncate">
                VIN: CAT0289DJ830219 • PIN #8841-B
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
          {/* Classification */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Equipment Classification:
            </label>
            <Input
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              className="text-xs font-medium h-10 rounded-2xl border-border/80"
            />
          </div>

          {/* Year Make Model */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Year, Make & Model:
            </label>
            <div className="relative">
              <Input
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                className="text-xs font-medium h-10 pr-9 rounded-2xl border-border/80"
              />
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-emerald-600 pointer-events-none" />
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
              Estimated Replacement Value:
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
                Company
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

          {/* Active Staging Location */}
          <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-0.5">
            <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-muted-foreground">
              <MapPin className="size-3 text-primary" />
              <span>Active Staging Location:</span>
            </div>
            <p className="font-bold text-foreground text-xs leading-snug">{activeJob.name}</p>
            <p className="text-[11px] text-muted-foreground">Deck B North Concrete Staging Yard</p>
          </div>

          {/* Policy Effective Date */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="size-3.5 text-primary" />
              <span className="font-bold uppercase text-[10px]">Policy Effective Date:</span>
            </div>
            <span className="font-bold text-foreground text-[11px]">Today (Immediate)</span>
          </div>

          {/* Delivery Condition Photo */}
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

      {/* 3. Immediate Binder Confirmation Card */}
      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-950 dark:text-amber-100 shadow-xs space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
            <ShieldCheck className="size-5" />
          </div>
          <h4 className="text-xs font-bold leading-tight text-amber-950 dark:text-amber-200">Immediate Binder Confirmation</h4>
        </div>
        <p className="text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed font-medium">
          Upon submission, the SiteShield insurance dispatch desk attaches an inland marine floater certificate <span className="font-mono text-amber-950 dark:text-white font-black">#FL-8841-CAT</span> and automatically transmits signed proof of coverage to project risk management.
        </p>
      </div>

      {/* Submit Button */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full h-12 text-xs font-black bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
        >
          <CheckCircle2 className="size-4" />
          <span>{isSubmitting ? "Transmitting Details..." : "SUBMIT EQUIPMENT ADDITION REQUEST"}</span>
        </Button>

        <p className="text-center text-[10.5px] text-muted-foreground flex items-center justify-center gap-1 font-medium">
          <Lock className="size-3 text-emerald-600" />
          <span>Transmits equipment specifications to broker back-office for endorsement</span>
        </p>

        {/* Pre-operation checklist status */}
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
              <span className="text-[10px] text-muted-foreground">Tap to launch walkaround checklist</span>
            </div>
          </div>
          <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold px-2 py-0.5 group-hover:scale-105 transition-transform">
            Launch Checklist
          </Badge>
        </div>
      </div>
    </div>
  )
}
