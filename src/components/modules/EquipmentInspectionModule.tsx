import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import {
  ArrowLeft,
  Truck,
  CheckCircle2,
  XCircle,
  Camera,
  AlertTriangle,
  Send,
  Save,
  Wrench,
  Fuel,
} from "lucide-react"

export function EquipmentInspectionModule() {
  const {
    closeModule,
    equipmentFleet,
    activeJob,
    bossEmail,
    addSubmission,
    language,
    t,
  } = useApp()

  const [selectedUnitId, setSelectedUnitId] = React.useState(equipmentFleet[0]?.id || "")
  const [currentHoursMiles, setCurrentHoursMiles] = React.useState("1,420 Hours")

  const defaultInspectionItems = [
    { id: "ei-1", label: "Tires, Tracks, Wheels & Lug Nuts condition", status: "pass", notes: "" },
    { id: "ei-2", label: "Brakes, Parking Brake & Emergency Cutoff", status: "pass", notes: "" },
    { id: "ei-3", label: "Headlights, Tail Lights, Strobes & Work Lights", status: "pass", notes: "" },
    { id: "ei-4", label: "Audible Reverse Backup Alarm & Horn Function", status: "pass", notes: "" },
    { id: "ei-5", label: "Seat Belt & Operator Restraint Harness intact", status: "pass", notes: "" },
    { id: "ei-6", label: "Windshield, Mirrors & Forward Dash Camera", status: "pass", notes: "" },
    { id: "ei-7", label: "Hydraulic Fluid, Engine Oil, Coolant (No Leaks)", status: "pass", notes: "" },
    { id: "ei-8", label: "Fire Extinguisher mounted and charged in cab", status: "pass", notes: "" },
    { id: "ei-9", label: "Structural Boom / Chute / Outrigger pins locked", status: "pass", notes: "" },
  ]

  const [items, setItems] = React.useState(defaultInspectionItems)
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const selectedEquipment = equipmentFleet.find((e) => e.id === selectedUnitId) || equipmentFleet[0]

  const handleStatusChange = (id: string, status: "pass" | "fail") => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    )
  }

  const handleNotesChange = (id: string, notes: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    )
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    const hasFails = items.some((i) => i.status === "fail")

    await addSubmission({
      moduleType: "equipment_inspection",
      title: `Pre-Trip Inspection: Unit #${selectedEquipment.unitNumber} (${selectedEquipment.make} ${selectedEquipment.model})`,
      data: {
        unitNumber: selectedEquipment.unitNumber,
        vinSerial: selectedEquipment.vinOrSerial,
        makeModel: `${selectedEquipment.make} ${selectedEquipment.model}`,
        hoursMiles: currentHoursMiles,
        jobSite: activeJob.name,
        inspectionResult: hasFails ? "Deficiencies Flagged" : "Passed 100%",
        defects: items.filter((i) => i.status === "fail"),
      },
      recipients: [bossEmail, "fleet@titanconcrete-ca.com"],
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
            {language === "es" ? "Inspección de Equipo / Vehículo" : "Equipment & Vehicle Inspection"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Daily Pre-Shift Mechanical Checklist
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 13/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        {/* Machine Selector */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Select Fleet Machine to Inspect
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold"
            >
              {equipmentFleet.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  Unit #{eq.unitNumber} - {eq.year} {eq.make} {eq.model} ({eq.type})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-border/50">
              <div>
                <span className="text-[10px] text-muted-foreground">VIN / Serial #:</span>
                <p className="font-mono font-semibold text-foreground truncate">
                  {selectedEquipment.vinOrSerial}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground">Operating Hours / Odometer:</span>
                <Input
                  value={currentHoursMiles}
                  onChange={(e) => setCurrentHoursMiles(e.target.value)}
                  className="text-xs h-8 font-semibold mt-0.5"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Inspection Items */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Daily Safety & Mechanical Items (9-Point Check)
          </h3>

          {items.map((item, idx) => {
            const isFailed = item.status === "fail"
            return (
              <div
                key={item.id}
                className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                  isFailed ? "border-rose-500/50 bg-rose-500/5" : "border-border bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground leading-snug">
                    {idx + 1}. {item.label}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "pass")}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 ${
                        item.status === "pass"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      <CheckCircle2 className="size-3" /> Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(item.id, "fail")}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 ${
                        item.status === "fail"
                          ? "bg-rose-600 text-white shadow-xs"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      <XCircle className="size-3" /> Defect
                    </button>
                  </div>
                </div>

                {isFailed && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-2 animate-in fade-in-50">
                    <Input
                      placeholder="Describe mechanical defect and maintenance action required..."
                      value={item.notes}
                      onChange={(e) => handleNotesChange(item.id, e.target.value)}
                      className="text-xs bg-background"
                    />
                    <div className="flex items-center justify-between text-xs text-rose-700 dark:text-rose-400 font-semibold">
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="size-3" /> Needs Shop Repair
                      </span>
                      <Button variant="outline" size="xs" className="h-6 text-[10px] gap-1 bg-background">
                        <Camera className="size-3" /> Snap Defect Photo
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Sign-off */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h5 className="text-xs font-bold text-foreground">
              Operator Daily Pre-Shift Attestation
            </h5>
            <SignaturePad onSave={setSignatureData} />
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Submit Equipment Pre-Trip Inspection
          </Button>
        </div>
      </div>
    </div>
  )
}
