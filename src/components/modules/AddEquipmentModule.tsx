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
} from "lucide-react"

export function AddEquipmentModule() {
  const {
    closeModule,
    activeJob,
    addEquipmentFleetItem,
    brokerEmail,
    addSubmission,
    language,
    t,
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          Module 5/14
        </Badge>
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
              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[9.5px] font-bold">
                Instant Binder
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Agregue nuevos vehículos, remolques o maquinaria pesada a la póliza con confirmación automática."
                : "Bind newly delivered heavy equipment, boom trucks, or trailers onto floater schedule instantly."}
            </p>
          </div>
        </div>
      </div>

        {/* Smart Plate & VIN Capture Card */}
        <div className="rounded-3xl border border-border bg-card p-4 shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
              Smart Plate & VIN Capture
            </h4>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-0 text-[9.5px] font-bold gap-1">
              <Sparkles className="size-3" />
              Vision AI 2.4
            </Badge>
          </div>

          {/* Camera Viewfinder Mock */}
          <div
            onClick={handleSimulateOCR}
            className="relative rounded-2xl border-2 border-dashed border-amber-500/50 bg-amber-500/5 hover:bg-amber-500/10 p-6 flex flex-col items-center justify-center text-center cursor-pointer shadow-xs group transition-colors"
          >
            <div className="size-12 rounded-2xl bg-amber-600 flex items-center justify-center text-white mb-2 shadow-md group-hover:scale-105 transition-transform">
              <Camera className="size-6" />
            </div>
            <h5 className="text-sm font-bold text-foreground leading-snug">
              Snap VIN or Serial Plate Photo
            </h5>
            <p className="text-[10.5px] text-muted-foreground mt-1 max-w-xs">
              AI automatically extracts Year, Make, Model & Serial Number in daylight conditions.
            </p>
          </div>

          {/* Extracted Check Checkpoint */}
          <div className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/40 border border-border/60 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-700 shrink-0 flex items-center justify-center text-[10px]">
                <CheckCircle2 className="size-5 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-foreground truncate text-xs">Caterpillar 289D3...</span>
                  <Badge className="bg-emerald-500/15 text-emerald-700 border-0 text-[8.5px] h-3.5 px-1 font-bold">
                    99.4% OCR
                  </Badge>
                </div>
                <p className="text-[10px] text-muted-foreground font-mono truncate">PLATE #CAT0289DP38 • PIN...</p>
                <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                  <Check className="size-3" /> Data extracted and verified
                </p>
              </div>
            </div>
            <Button variant="ghost" size="xs" onClick={handleSimulateOCR} className="h-7 px-2">
              <RefreshCw className={`size-3.5 ${isScanning ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* Equipment Specifications Form */}
        <div className="rounded-3xl border border-border bg-card p-4 shadow-md space-y-3.5">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
              Equipment Specifications
            </h4>
            <Badge variant="outline" className="text-[9px] text-amber-700 dark:text-amber-400 border-amber-500/30">
              EDITABLE FIELDS
            </Badge>
          </div>

          {/* Classification */}
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Equipment Classification
            </label>
            <Input
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              className="text-xs font-medium h-10"
            />
          </div>

          {/* Year Make Model */}
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Year, Make & Model
            </label>
            <div className="relative">
              <Input
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                className="text-xs font-medium h-10 pr-8"
              />
              <CheckCircle2 className="absolute right-2.5 top-3 size-4 text-emerald-600" />
            </div>
          </div>

          {/* Serial / VIN Code */}
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Serial / VIN Code
            </label>
            <div className="relative">
              <Input
                value={vinSerial}
                onChange={(e) => setVinSerial(e.target.value)}
                className="text-xs font-mono font-bold uppercase tracking-wider h-10 pr-8 bg-muted/20"
              />
              <Lock className="absolute right-2.5 top-3 size-3.5 text-muted-foreground" />
            </div>
          </div>

          {/* Estimated Value */}
          <div className="space-y-1">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Estimated Replacement Value
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-xs font-bold text-muted-foreground">$</span>
              <Input
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="text-xs font-bold pl-7 pr-12 h-10"
              />
              <span className="absolute right-3 top-3 text-[10px] font-mono text-muted-foreground">USD</span>
            </div>
          </div>

          {/* Ownership Pills */}
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
              Ownership & Responsibility
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-muted/60 text-xs">
              <button
                type="button"
                onClick={() => setOwnership("owned")}
                className={`py-2 rounded-xl text-center font-bold transition-all ${
                  ownership === "owned"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                Company Owned
              </button>
              <button
                type="button"
                onClick={() => setOwnership("rented")}
                className={`py-2 rounded-xl text-center font-bold transition-all ${
                  ownership === "rented"
                    ? "bg-background text-foreground shadow-xs border border-border"
                    : "text-muted-foreground"
                }`}
              >
                Rented / Leased
              </button>
              <button
                type="button"
                onClick={() => setOwnership("sub")}
                className={`py-2 rounded-xl text-center font-bold transition-all ${
                  ownership === "sub"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                Subcontractor
              </button>
            </div>
          </div>

          {/* Active Staging Location */}
          <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-1">
            <p className="text-[10px] uppercase font-bold text-muted-foreground">Active Staging Location</p>
            <p className="font-bold text-foreground">Skyline Tower - Job #8841</p>
            <p className="text-[11px] text-muted-foreground">Deck B North Concrete Staging Yard</p>
          </div>

          {/* Policy Effective Date */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="size-4 text-primary" />
              <span className="font-bold uppercase text-[10px]">Policy Effective Date:</span>
            </div>
            <span className="font-bold text-foreground text-[11px]">Today (Immediate Floater Attachment)</span>
          </div>

          {/* Delivery Condition Photo */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground truncate text-xs">Delivery_Condition_CAT...</p>
              <p className="text-[10px] text-muted-foreground">Logged at gate delivery • 3.2 MB</p>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-0 text-[9px] font-bold">
              Attached
            </Badge>
          </div>
        </div>

        {/* Immediate Binder Confirmation Card */}
        <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-950 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700">
              <ShieldCheck className="size-5" />
            </div>
            <h4 className="text-xs font-bold leading-tight text-amber-950">Immediate Binder Confirmation</h4>
          </div>
          <p className="text-[11px] text-amber-900 leading-relaxed">
            Upon submission, the SiteShield insurance dispatch desk attaches an inland marine floater certificate <span className="font-mono text-amber-800 font-bold">#FL-8841-CAT</span> and automatically transmits signed proof of coverage to Foreman Dave Miller and project risk management.
          </p>
        </div>

        {/* Submit Button */}
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full h-12 text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md gap-2"
        >
          <CheckCircle2 className="size-4" />
          SUBMIT & BIND COVERAGE NOW
        </Button>

        <p className="text-center text-[10px] text-muted-foreground flex items-center justify-center gap-1">
          <Lock className="size-3 text-emerald-600" />
          Sends verified equipment package to insurance dispatch desk
        </p>

        {/* Pre-operation checklist status */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-primary/10 border border-primary/20 text-xs">
          <span className="font-bold text-foreground text-xs flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-primary" />
            Pre-Operation Checklist Status
          </span>
          <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold">
            Ready for Inspection
          </Badge>
        </div>
      </div>
  )
}
