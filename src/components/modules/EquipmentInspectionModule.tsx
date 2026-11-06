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
  ChevronDown,
  Check,
} from "lucide-react"

export function EquipmentInspectionModule() {
  const {
    closeModule,
    equipmentFleet,
    activeJob,
    bossEmail,
    addSubmission,
    showToast,
    language,
    t,
  } = useApp()

  const [selectedUnitId, setSelectedUnitId] = React.useState(equipmentFleet[0]?.id || "")
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = React.useState(false)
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
    if (!signatureData) {
      showToast("Signature Required", "Please provide your operator signature before submitting.", "error")
      return
    }

    setIsSubmitting(true)
    const hasFails = items.some((i) => i.status === "fail")

    try {
      await addSubmission({
        moduleType: "equipment_inspection",
        title: `Pre-Trip Inspection: Unit #${selectedEquipment.unitNumber} (${selectedEquipment.make} ${selectedEquipment.model})`,
        data: {
          unitNumber: selectedEquipment.unitNumber,
          vinSerial: selectedEquipment.vinOrSerial,
          makeModel: `${selectedEquipment.make} ${selectedEquipment.model}`,
          hoursMiles: currentHoursMiles,
          jobSite: activeJob.name,
          inspectionResult: hasFails ? "Deficiencies Flagged - Out of Service" : "Passed 100% - In Service",
          defects: items.filter((i) => i.status === "fail"),
        },
        recipients: [bossEmail, "fleet@titanconcrete-ca.com"].filter(Boolean),
        signatureUri: signatureData,
      })

      if (hasFails) {
        showToast(
          "Deficiencies Flagged",
          `Unit #${selectedEquipment.unitNumber} tagged OUT OF SERVICE. Mechanics & Boss notified.`,
          "warning"
        )
      } else {
        showToast(
          "Inspection Passed",
          `Unit #${selectedEquipment.unitNumber} passed 9-point pre-trip and is cleared for service.`,
          "success"
        )
      }
      closeModule()
    } catch (err: any) {
      console.error("[EquipmentInspectionModule] Submit error:", err)
      showToast("Submission Error", err?.message || "Failed to submit equipment inspection.", "error")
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <Truck className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Inspección de Equipo / Vehículo" : "Equipment & Vehicle Inspection"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 bg-primary/5 shrink-0">
                Pre-Shift Check
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Inspección mecánica obligatoria antes de operar bombas, grúas o camiones en obra."
                : "Daily pre-shift mechanical walk-around and safety sign-off for heavy fleet machinery."}
            </p>
          </div>
        </div>
      </div>
        {/* Machine Selector */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Select Fleet Machine to Inspect
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUnitDropdownOpen(!isUnitDropdownOpen)}
                className="w-full h-11 rounded-2xl border border-border/80 bg-background px-3.5 text-xs font-bold text-foreground flex items-center justify-between shadow-2xs cursor-pointer hover:border-primary/50 transition-all text-left"
              >
                <span className="truncate pr-2">
                  Unit #{selectedEquipment.unitNumber} - {selectedEquipment.year} {selectedEquipment.make} {selectedEquipment.model} ({selectedEquipment.type})
                </span>
                <ChevronDown className={`size-4 text-muted-foreground shrink-0 transition-transform duration-200 ${isUnitDropdownOpen ? "rotate-180 text-primary" : ""}`} />
              </button>

              {isUnitDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsUnitDropdownOpen(false)}
                  />
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl border border-border bg-card p-1 shadow-xl space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 max-h-60 overflow-y-auto">
                    {equipmentFleet.map((eq) => {
                      const isSelected = selectedUnitId === eq.id
                      return (
                        <button
                          key={eq.id}
                          type="button"
                          onClick={() => {
                            setSelectedUnitId(eq.id)
                            setIsUnitDropdownOpen(false)
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? "bg-primary/10 text-primary font-bold"
                              : "text-foreground hover:bg-muted/60 font-medium"
                          }`}
                        >
                          <span className="truncate pr-2">
                            Unit #{eq.unitNumber} - {eq.year} {eq.make} {eq.model} ({eq.type})
                          </span>
                          {isSelected && <Check className="size-3.5 text-primary shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>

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
  )
}
