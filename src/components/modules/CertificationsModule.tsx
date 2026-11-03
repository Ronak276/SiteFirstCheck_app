import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  Award,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ScanLine,
  User,
  Plus,
  ShieldCheck,
} from "lucide-react"

export function CertificationsModule() {
  const {
    closeModule,
    crew,
    certifications,
    addCertificationRecord,
    language,
    t,
  } = useApp()

  const [showAddModal, setShowAddModal] = React.useState(false)
  const [isScanning, setIsScanning] = React.useState(false)
  const [selectedWorkerId, setSelectedWorkerId] = React.useState(crew[0]?.id || "")
  const [certType, setCertType] = React.useState("Rough Terrain Forklift (Telehandler)")
  const [certNumber, setCertNumber] = React.useState("CERT-89012-CA")
  const [issueDate, setIssueDate] = React.useState("2024-04-10")
  const [expirationDate, setExpirationDate] = React.useState("2027-04-10")
  const [issuer, setIssuer] = React.useState("National Safety Council")
  const [hasScanned, setHasScanned] = React.useState(false)
  // Dynamic date calculation as of review date
  const getCertCalculation = (expirationDate: string) => {
    // Uses current local date or Nov 2, 2026
    const today = new Date("2026-11-02")
    const exp = new Date(expirationDate)
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) {
      return {
        status: "expired",
        days: Math.abs(diffDays),
        label: `Expired ${Math.abs(diffDays)} days ago`,
        isExpired: true,
        isExpiring: false,
        isValid: false,
      }
    } else if (diffDays <= 30) {
      return {
        status: "expiring_soon",
        days: diffDays,
        label: `Expires in ${diffDays} days`,
        isExpired: false,
        isExpiring: true,
        isValid: false,
      }
    } else {
      return {
        status: "valid",
        days: diffDays,
        label: `Valid (${diffDays} days left)`,
        isExpired: false,
        isExpiring: false,
        isValid: true,
      }
    }
  }

  const expiringCerts = certifications
    .map((c) => ({ ...c, calc: getCertCalculation(c.expirationDate) }))
    .filter((c) => c.calc.isExpiring || c.calc.isExpired)

  const handleSimulateScan = () => {
    setIsScanning(true)
    setTimeout(() => {
      setCertType("Competent Person: Excavation & Trenching")
      setCertNumber("CP-EXC-99120")
      setIssueDate("2024-08-15")
      setExpirationDate("2027-08-15")
      setIssuer("Cal/OSHA Safety Training Institute")
      setHasScanned(true)
      setIsScanning(false)
    }, 1400)
  }

  const handleSaveCert = () => {
    const worker = crew.find((w) => w.id === selectedWorkerId)
    if (!worker) return

    addCertificationRecord({
      workerId: worker.id,
      workerName: worker.name,
      certType,
      certNumber,
      issueDate,
      expirationDate,
      issuer,
      status: "valid",
    })
    setShowAddModal(false)
    setHasScanned(false)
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
            <Award className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Certificaciones de Trabajadores" : "Employee Certifications Tracker"}
              </h2>
              <Badge variant="warning" className="text-[9.5px] font-bold shrink-0">
                2 Expiring
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Gestión de tarjetas OSHA 10/30, licencias de operadores y alertas de vencimiento con 30 días de anticipación."
                : "OSHA 10/30, heavy equipment licenses, and proactive 30-day expiration alerts."}
            </p>
          </div>
        </div>
      </div>
        {/* Advance Expiration Alert Banner */}
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
              Advance Expiration Alerts (Within 30 Days)
            </span>
            <Badge variant="warning" className="text-[10px] h-5">
              2 Workers Expiring
            </Badge>
          </div>
          <ul className="text-[11px] text-amber-900/90 dark:text-amber-200/90 space-y-1 list-disc list-inside">
            <li>
              <strong>Carlos Mendez's</strong> Rough Terrain Forklift certification expires in 21 days (Oct 20, 2026).
            </li>
            <li>
              <strong>Mateo Gutierrez's</strong> Competent Person Fall Protection expires in 30 days.
            </li>
          </ul>
        </div>

        {/* Header with Add Button */}
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Active Crew Certification Records
          </h3>
          <Button
            type="button"
            size="xs"
            onClick={() => setShowAddModal(true)}
            className="text-xs gap-1"
          >
            <Plus className="size-3.5" />
            Add Certification
          </Button>
        </div>

        {/* Certifications List */}
        <div className="space-y-3">
          {certifications.map((cert) => {
            const isExpiring = cert.status === "expiring_soon"
            const isExpired = cert.status === "expired"

            return (
              <div
                key={cert.id}
                className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                  isExpired
                    ? "border-rose-500/40 bg-rose-500/5"
                    : isExpiring
                    ? "border-amber-500/40 bg-amber-500/5"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
                      <Award className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-foreground truncate">
                        {cert.certType}
                      </h4>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium mt-0.5">
                        <User className="size-3 text-primary" />
                        {cert.workerName}
                      </p>
                    </div>
                  </div>

                  {isExpired ? (
                    <Badge className="bg-rose-500/15 text-rose-800 border border-rose-500/30 text-[10px] font-bold">
                      Expired
                    </Badge>
                  ) : isExpiring ? (
                    <Badge variant="warning" className="text-[10px]">
                      Expires in &lt; 30 Days
                    </Badge>
                  ) : (
                    <Badge variant="success" className="text-[10px]">
                      Valid
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50 text-[11px] text-muted-foreground">
                  <div>
                    <span>License / Cert #:</span>
                    <p className="font-mono font-semibold text-foreground">{cert.certNumber}</p>
                  </div>
                  <div>
                    <span>Expiration Date:</span>
                    <p className="font-mono font-semibold text-foreground">{cert.expirationDate}</p>
                  </div>
                </div>

                <div className="text-[10px] text-muted-foreground flex items-center justify-between">
                  <span>Issuer: {cert.issuer}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    Verified Digital Record
                  </span>
                </div>
              </div>
            )
          })}
        </div>

      {/* Add New Certification Card Modal with OCR Photo Scanner */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-foreground">
                Add Worker Certification
              </h4>
              {hasScanned && (
                <InvisibleAIPill label="OCR Extracted" confidence="98%" />
              )}
            </div>

            {/* OCR Card Scanner Simulation */}
            <div className="p-3.5 rounded-2xl border-2 border-dashed border-border bg-muted/30 text-center space-y-2">
              {isScanning ? (
                <div className="py-2 space-y-2">
                  <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                  <p className="text-xs font-semibold text-primary">Scanning Card with AI...</p>
                </div>
              ) : hasScanned ? (
                <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold bg-background p-2 rounded-xl border border-emerald-500/20">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4" /> Card Scanned & Extracted
                  </span>
                  <Button variant="ghost" size="xs" onClick={handleSimulateScan}>
                    Rescan
                  </Button>
                </div>
              ) : (
                <div className="py-2 space-y-2">
                  <ScanLine className="size-6 text-muted-foreground mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    Snap photo of physical wallet card for automatic extraction
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleSimulateScan}
                    className="text-xs gap-1.5"
                  >
                    <Camera className="size-3" />
                    Scan Card Photo
                  </Button>
                </div>
              )}
            </div>

            {/* Form Fields */}
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Worker Name:
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs"
                >
                  {crew.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Certification Title:
                </label>
                <Input
                  value={certType}
                  onChange={(e) => setCertType(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Certification / License #:
                </label>
                <Input
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  className="text-xs h-9 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground font-semibold block mb-1">
                    Issue Date:
                  </label>
                  <Input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground font-semibold block mb-1">
                    Expiration Date:
                  </label>
                  <Input
                    type="date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1">
                  Issuing Agency / Entity:
                </label>
                <Input
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className="flex-1 text-xs"
              >
                Cancel
              </Button>
              <Button onClick={handleSaveCert} className="flex-1 text-xs font-bold">
                Save Record
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
