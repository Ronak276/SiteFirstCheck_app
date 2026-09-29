import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  Truck,
  Camera,
  Sparkles,
  Send,
  Save,
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  AlertCircle,
  ScanLine,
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

  const [unitNumber, setUnitNumber] = React.useState("PUMP-08")
  const [vinSerial, setVinSerial] = React.useState("PZ202688410X")
  const [year, setYear] = React.useState("2026")
  const [make, setMake] = React.useState("Schwing America")
  const [model, setModel] = React.useState("SP-500 Stationary Concrete Pump")
  const [type, setType] = React.useState("High-Pressure Concrete Line Pump")
  const [estimatedValue, setEstimatedValue] = React.useState("148000")
  const [hasScannedPhoto, setHasScannedPhoto] = React.useState(true)
  const [isScanning, setIsScanning] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSimulateOCR = () => {
    setIsScanning(true)
    setTimeout(() => {
      setVinSerial("1FD0X5HT8REA90422")
      setYear("2025")
      setMake("Caterpillar")
      setModel("289D3 Compact Track Loader")
      setType("Heavy Skid Steer / Loader")
      setEstimatedValue("92500")
      setUnitNumber("SKID-05")
      setHasScannedPhoto(true)
      setIsScanning(false)
    }, 1500)
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    const valNumber = parseInt(estimatedValue, 10) || 0

    // Add to active fleet
    addEquipmentFleetItem({
      unitNumber,
      year,
      make,
      model,
      type,
      vinOrSerial: vinSerial,
      estimatedValue: valNumber,
      status: "active",
      photoUri: "https://images.unsplash.com/photo-1579487785973-74d2ca7abdd5?auto=format&fit=crop&w=400&q=80",
    })

    // Transmit submission
    await addSubmission({
      moduleType: "add_equipment",
      title: `Equipment Policy Addition: Unit #${unitNumber} (${year} ${make} ${model})`,
      data: {
        unitNumber,
        vinOrSerial: vinSerial,
        year,
        make,
        model,
        type,
        estimatedValue: valNumber,
        jobSiteAllocated: activeJob.name,
      },
      recipients: [brokerEmail],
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
            {language === "es" ? "Agregar Nuevo Equipo / Vehículo" : "Add Equipment / Vehicle"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            VIN OCR Scan & Policy Addition
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 5/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        {/* VIN / Serial Photo OCR Scanner Card */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <ScanLine className="size-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">
                  VIN Plate / Serial Number Photo OCR
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Snap photo of machine data plate for instant auto-fill
                </p>
              </div>
            </div>
            {hasScannedPhoto && (
              <InvisibleAIPill label="OCR Extracted (Editable)" confidence="99%" />
            )}
          </div>

          <div className="relative rounded-2xl border-2 border-dashed border-border bg-muted/30 p-4 flex flex-col items-center justify-center text-center gap-2.5 overflow-hidden">
            {isScanning ? (
              <div className="py-4 space-y-2">
                <div className="size-10 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                <p className="text-xs font-semibold text-primary animate-pulse">
                  Scanning VIN Data Plate & Decoding Specs...
                </p>
              </div>
            ) : hasScannedPhoto ? (
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between bg-background/80 p-2.5 rounded-xl border border-border/60 text-xs">
                  <div className="flex items-center gap-2 text-emerald-600 font-semibold">
                    <CheckCircle2 className="size-4" />
                    <span>VIN Plate Scanned: {vinSerial}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleSimulateOCR}
                    className="text-[11px] text-primary h-6"
                  >
                    Rescan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-2 space-y-2">
                <Camera className="size-8 text-muted-foreground mx-auto" />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSimulateOCR}
                  className="text-xs gap-1.5"
                >
                  <Camera className="size-3.5" />
                  Take VIN / Serial Photo
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Equipment Specs Form (Fully Reviewable & Editable) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Equipment Details & Valuation
            </CardTitle>
            <CardDescription>
              Verify the extracted data before sending to the insurance underwriter:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Unit / Fleet Tag #:
                </label>
                <Input
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(e.target.value)}
                  className="text-xs font-mono font-bold"
                  placeholder="e.g. TRUCK-08"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Model Year:
                </label>
                <Input
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="text-xs"
                  placeholder="2026"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Manufacturer / Make:
                </label>
                <Input
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Putzmeister, CAT, Ford"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Model:
                </label>
                <Input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. TK-40, F-550"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                VIN / Full Serial Number:
              </label>
              <Input
                value={vinSerial}
                onChange={(e) => setVinSerial(e.target.value)}
                className="text-xs font-mono uppercase tracking-wider"
                placeholder="17-Digit VIN or Serial #"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Equipment Category / Type:
                </label>
                <Input
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Trailer Pump, Telehandler"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Estimated Insurable Value ($ USD):
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    type="number"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    className="text-xs pl-8 font-semibold"
                    placeholder="125000"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Insurance Routing Notice */}
        <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 text-xs space-y-1">
          <p className="font-bold text-foreground flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-primary" />
            Underwriting Policy Transmission
          </p>
          <p className="text-[11px] text-muted-foreground">
            Upon submission, this machine is added to your active inventory and transmitted to Reliable Risk Management to be scheduled on your Commercial Inland Marine / Auto policy.
          </p>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !unitNumber || !make}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Transmit Equipment Addition to Back-Office
          </Button>
        </div>
      </div>
    </div>
  )
}
