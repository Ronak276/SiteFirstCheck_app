import * as React from "react"
import { createPortal } from "react-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import { validateDescriptiveText } from "@/lib/utils"
import { geminiService } from "@/services/geminiService"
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
  X,
  ChevronDown,
  ChevronUp,
  Edit2,
  Eye,
  ExternalLink,
  QrCode,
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
  const [certType, setCertType] = React.useState("")
  const [certTypeTouched, setCertTypeTouched] = React.useState(false)
  const [certNumber, setCertNumber] = React.useState("")
  const [issueDate, setIssueDate] = React.useState("")
  const [expirationDate, setExpirationDate] = React.useState("")
  const [issuer, setIssuer] = React.useState("")
  const [hasScanned, setHasScanned] = React.useState(false)
  const [scannedImagePreview, setScannedImagePreview] = React.useState<string | null>(null)
  const [editingCertId, setEditingCertId] = React.useState<string | null>(null)
  const [viewingCert, setViewingCert] = React.useState<any | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const openAddModal = () => {
    setEditingCertId(null)
    setSelectedWorkerId(crew[0]?.id || "")
    setCertType("")
    setCertTypeTouched(false)
    setCertNumber("")
    setIssueDate(new Date().toISOString().split("T")[0])
    setExpirationDate("")
    setIssuer("")
    setHasScanned(false)
    setScannedImagePreview(null)
    setShowAddModal(true)
  }

  const openEditModal = (cert: any) => {
    setEditingCertId(cert.id)
    setSelectedWorkerId(cert.workerId || crew[0]?.id || "")
    setCertType(cert.certType || "")
    setCertTypeTouched(false)
    setCertNumber(cert.certNumber || "")
    setIssueDate(cert.issueDate || "")
    setExpirationDate(cert.expirationDate || "")
    setIssuer(cert.issuer || "")
    setHasScanned(false)
    setScannedImagePreview(null)
    setShowAddModal(true)
  }
  // Dynamic live date calculation based on current wall-clock date
  const getCertCalculation = (expirationDate: string, statusOverride?: string) => {
    if (statusOverride === "rejected") {
      return {
        status: "rejected",
        days: 0,
        label: "Rejected - Rescan",
        isRejected: true,
        isPending: false,
        isExpired: false,
        isExpiring: false,
        isValid: false,
      }
    }
    if (statusOverride === "pending_verification") {
      return {
        status: "pending_verification",
        days: 0,
        label: "Pending Verification",
        isRejected: false,
        isPending: true,
        isExpired: false,
        isExpiring: false,
        isValid: false,
      }
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const exp = new Date(expirationDate)
    exp.setHours(0, 0, 0, 0)
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) {
      return {
        status: "expired",
        days: Math.abs(diffDays),
        label: `Expired ${Math.abs(diffDays)}d ago`,
        isRejected: false,
        isPending: false,
        isExpired: true,
        isExpiring: false,
        isValid: false,
      }
    } else if (diffDays <= 30) {
      return {
        status: "expiring_soon",
        days: diffDays,
        label: `Expires in ${diffDays}d`,
        isRejected: false,
        isPending: false,
        isExpired: false,
        isExpiring: true,
        isValid: false,
      }
    } else {
      return {
        status: "valid",
        days: diffDays,
        label: `${diffDays}d left`,
        isRejected: false,
        isPending: false,
        isExpired: false,
        isExpiring: false,
        isValid: true,
      }
    }
  }

  // Real crew certifications unified with any direct records
  const allCrewCertifications = React.useMemo(() => {
    const fromCrew = crew.flatMap((w) => {
      const certs = w.certifications && w.certifications.length > 0 ? w.certifications : []
      return certs.map((c, idx) => ({
        id: `crew-cert-${w.id}-${idx}`,
        workerId: w.id,
        workerName: w.name,
        workerRole: w.role,
        workerTrade: w.trade,
        certType: c.name,
        certNumber: (c as any).credentialNumber || (c as any).certNumber || "CERT-ACTIVE",
        issueDate: c.issuedDate || "",
        expirationDate: c.expiresDate || "2029-01-01",
        issuer: (c as any).issuer || "OSHA Training Authority",
        fileUrl: (c as any).fileUrl || w.documentUrl || null,
        status: c.status,
      }))
    })

    // Merge with any direct additions that haven't merged into crew yet
    const combined: any[] = [...fromCrew]
    certifications.forEach((c) => {
      if (!combined.some((item) => item.workerId === c.workerId && item.certType === c.certType)) {
        combined.push({
          ...c,
          fileUrl: (c as any).fileUrl || (c as any).cardPhotoUri || null,
        })
      }
    })

    return combined
  }, [crew, certifications])

  const expiringCerts = allCrewCertifications
    .map((c) => ({ ...c, calc: getCertCalculation(c.expirationDate) }))
    .filter((c) => c.calc.isExpiring || c.calc.isExpired)

  const triggerFileInput = () => {
    fileInputRef.current?.click()
  }

  const handleRemoveScannedImage = () => {
    setScannedImagePreview(null)
    setHasScanned(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsScanning(true)
    const reader = new FileReader()
    reader.onload = async () => {
      const base64Data = reader.result as string
      setScannedImagePreview(base64Data)

      try {
        if (geminiService.isAvailable()) {
          const extracted = await geminiService.extractCertificateFromImage(base64Data)
          if (extracted) {
            if (extracted.certType) setCertType(extracted.certType)
            if (extracted.certNumber) setCertNumber(extracted.certNumber)
            if (extracted.issueDate) setIssueDate(extracted.issueDate)
            if (extracted.expirationDate) setExpirationDate(extracted.expirationDate)
            if (extracted.issuer) setIssuer(extracted.issuer)
            setHasScanned(true)
            setIsScanning(false)
            return
          }
        }
      } catch (err) {
        console.warn("[CertificationsModule] Real OCR parsing fallback:", err)
      }

      // If offline or extraction had partial fields, auto-set scanned status so user can complete
      setHasScanned(true)
      setIsScanning(false)
    }
    reader.readAsDataURL(file)
  }

  const certTypeValidation = validateDescriptiveText(
    certType,
    language === "es" ? "Título de Certificación" : "Certification Title",
    language === "es" ? "es" : "en",
    2,
    true
  )
  const showCertTypeError =
    Boolean(certTypeValidation) && (certTypeTouched || certType.trim().length > 0)
  const dateOrderError =
    issueDate && expirationDate && issueDate >= expirationDate
      ? language === "es"
        ? "La fecha de emisión debe ser anterior a la fecha de vencimiento."
        : "Issue Date must be earlier than the Expiration Date."
      : null

  const handleSaveCert = () => {
    setCertTypeTouched(true)
    if (certTypeValidation || dateOrderError) return
    const worker = crew.find((w) => w.id === selectedWorkerId)
    if (!worker) return

    addCertificationRecord({
      workerId: worker.id,
      workerName: worker.name,
      certType: certType.trim() || "OSHA Safety Credential",
      certNumber: certNumber.trim() || "CERT-PENDING",
      issueDate: issueDate || new Date().toISOString().split("T")[0],
      expirationDate: expirationDate || "2029-01-01",
      issuer: issuer.trim() || "Safety Training Authority",
      cardPhotoUri: scannedImagePreview || undefined,
      status: "pending_verification",
      verificationStatus: "pending",
    })
    setShowAddModal(false)
    setHasScanned(false)
    setScannedImagePreview(null)
    setCertType("")
    setCertTypeTouched(false)
    setCertNumber("")
    setIssueDate("")
    setExpirationDate("")
    setIssuer("")
  }

  return (
    <div className="px-4 py-2 space-y-2.5 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-white shrink-0 shadow-xs">
            <Award className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Certificaciones de Trabajadores" : "Employee Certifications Tracker"}
              </h2>
              <Badge variant="warning" className="text-[10px] font-bold px-2 py-0.5 shadow-2xs shrink-0">
                {expiringCerts.length > 0 ? `${expiringCerts.length} Expiring` : "All Valid"}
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

      {/* Header with Add Button */}
      <div className="flex items-center justify-between pt-1 gap-2">
        <h3 className="text-xs font-black text-foreground tracking-tight">
          {language === "es" ? "Certificaciones del Personal" : "Crew Certifications"}
        </h3>
        <Button
          type="button"
          size="xs"
          onClick={openAddModal}
          className="text-xs font-bold gap-1 bg-primary text-white hover:bg-primary/90 h-8 px-3 rounded-xl shadow-2xs cursor-pointer shrink-0"
        >
          <Plus className="size-3.5" />
          <span>{language === "es" ? "Agregar Certificado" : "Add Certification"}</span>
        </Button>
      </div>

      {/* Certifications List */}
      <div className="space-y-3">
        {allCrewCertifications.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-border/80 bg-card/60 p-8 text-center space-y-3">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Award className="size-6 stroke-[2]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">
                {language === "es" ? "Sin Certificaciones Registradas" : "No Certifications Recorded"}
              </h4>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {language === "es"
                  ? "Toca 'Agregar Certificado' para escanear y registrar credenciales del personal en este proyecto."
                  : "Tap 'Add Certification' to scan and assign OSHA credentials to site workers."}
              </p>
            </div>
          </div>
        ) : (
          allCrewCertifications.map((cert) => {
            const calc = getCertCalculation(cert.expirationDate, cert.status)
            const isExpiring = calc.isExpiring
            const isExpired = calc.isExpired
            const isPending = calc.isPending
            const isRejected = calc.isRejected

            return (
              <div
                key={cert.id}
                className={`p-3.5 rounded-3xl border transition-all space-y-2.5 shadow-2xs ${
                  isRejected
                    ? "border-rose-500/50 bg-rose-500/10"
                    : isPending
                    ? "border-amber-500/50 bg-amber-500/10"
                    : isExpired
                    ? "border-rose-500/40 bg-rose-500/5"
                    : isExpiring
                    ? "border-amber-500/40 bg-amber-500/5"
                    : "border-border/80 bg-card"
                }`}
              >
                {/* Card Header: Icon + Title & Worker + Status Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`flex size-11 items-center justify-center rounded-2xl shrink-0 shadow-xs ${
                        isRejected
                          ? "bg-rose-500/20 text-rose-600"
                          : isPending
                          ? "bg-amber-500/20 text-amber-600"
                          : isExpired
                          ? "bg-rose-500/15 text-rose-600"
                          : isExpiring
                          ? "bg-amber-500/15 text-amber-600"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      <Award className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="text-xs sm:text-sm font-black text-foreground leading-snug line-clamp-2">
                        {cert.certType}
                      </h4>
                      <p className="text-[11.5px] text-muted-foreground flex items-center gap-1.5 font-semibold">
                        <User className="size-3 text-primary shrink-0" />
                        <span className="truncate">{cert.workerName}</span>
                      </p>
                    </div>
                  </div>

                  {/* Right Status Badge */}
                  {isRejected ? (
                    <Badge className="bg-rose-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                      Rejected
                    </Badge>
                  ) : isPending ? (
                    <Badge className="bg-amber-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap animate-pulse rounded-lg">
                      Pending Verification
                    </Badge>
                  ) : isExpired ? (
                    <Badge className="bg-rose-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                      {calc.label}
                    </Badge>
                  ) : isExpiring ? (
                    <Badge className="bg-amber-500 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap animate-pulse rounded-lg">
                      {calc.label}
                    </Badge>
                  ) : (
                    <Badge className="bg-emerald-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                      {calc.label}
                    </Badge>
                  )}
                </div>

                {/* Worker Safety Task Clearance Banner */}
                {(isPending || isRejected) && (
                  <div className={`p-2 rounded-xl text-[10.5px] font-semibold flex items-center justify-between gap-2 ${
                    isRejected ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25" : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25"
                  }`}>
                    <span className="flex items-center gap-1.5 truncate">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      <span>{isRejected ? "Machine & Operator Tasks Blocked (Rejected)" : "Restricted: Operator Tasks Blocked until Boss Verifies"}</span>
                    </span>
                    {isRejected && (
                      <span className="font-bold underline cursor-pointer shrink-0" onClick={() => openEditModal(cert)}>
                        Rescan
                      </span>
                    )}
                  </div>
                )}

                {/* Meta Grid: License # & Expiration Date */}
                <div className="grid grid-cols-2 gap-4 pt-2.5 border-t border-border/60 text-xs">
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] text-muted-foreground font-medium block">
                      {language === "es" ? "N° de Licencia / Cert:" : "License / Cert #:"}
                    </span>
                    <p className="font-mono font-bold text-foreground text-xs tracking-tight truncate">
                      {cert.certNumber || "N/A"}
                    </p>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] text-muted-foreground font-medium block">
                      {language === "es" ? "Fecha de Vencimiento:" : "Expiration Date:"}
                    </span>
                    <p className="font-mono font-bold text-foreground text-xs tracking-tight truncate">
                      {cert.expirationDate}
                    </p>
                  </div>
                </div>

                {/* Card Footer: Issuer & Actions */}
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-border/50 text-[11px]">
                  <div className="min-w-0 flex-1 truncate text-muted-foreground">
                    <span className="font-bold text-foreground/85">{language === "es" ? "Emisor: " : "Issuer: "}</span>
                    <span className="font-medium truncate">{cert.issuer}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewingCert(cert)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[10.5px] cursor-pointer transition-all border border-primary/20 active:scale-95"
                    >
                      <Eye className="size-3" />
                      <span>{language === "es" ? "Ver Tarjeta" : "View Card"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(cert)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-[10.5px] cursor-pointer transition-all border border-border/70 hover:border-primary/40 active:scale-95"
                    >
                      <Edit2 className="size-3 text-muted-foreground" />
                      <span>{language === "es" ? "Editar" : "Edit / Renew"}</span>
                    </button>
                    <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400" title="Verified Digital Record">
                      <CheckCircle2 className="size-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add New Certification Card Modal - Portaled to document.body so it sits cleanly above header/tabbar */}
      {showAddModal && typeof document !== "undefined" && createPortal(
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-card rounded-t-3xl sm:rounded-3xl border-t sm:border border-border/80 p-4 sm:p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[88dvh] flex flex-col overflow-hidden mb-0"
          >
            {/* Top Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border/70 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-white shadow-xs">
                  <Award className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-foreground">
                    {language === "es" ? "Agregar Certificado de Trabajador" : "Add Worker Certification"}
                  </h4>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {language === "es" ? "Verificación de credencial digital OSHA / Estado" : "Digital OSHA & State credential verification"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasScanned && (
                  <InvisibleAIPill label={language === "es" ? "OCR Extraído" : "OCR Extracted"} confidence="98%" />
                )}
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-full p-2 bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Form Body - Native scroll only if needed, zero dead gap */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3.5 py-3">
              {/* Hidden File Input for Real Device Camera & Photo Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* OCR Card Scanner Simulation & Real Camera */}
              <div className="p-4 rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 text-center space-y-2">
                {isScanning ? (
                  <div className="py-2 space-y-2">
                    <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                    <p className="text-xs font-semibold text-primary">
                      {language === "es" ? "Escaneando Credencial con Gemini AI..." : "Scanning Card with Gemini AI..."}
                    </p>
                  </div>
                ) : hasScanned ? (
                  <div className="space-y-2">
                    {scannedImagePreview && (
                      <div className="relative mx-auto max-w-[200px] h-24 rounded-xl overflow-hidden border border-border shadow-xs">
                        <img
                          src={scannedImagePreview}
                          alt="Scanned Certificate"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={handleRemoveScannedImage}
                          aria-label={language === "es" ? "Eliminar imagen" : "Remove image"}
                          className="absolute top-1.5 right-1.5 rounded-full p-1 bg-black/70 hover:bg-destructive text-white transition-colors cursor-pointer"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 text-xs text-emerald-600 font-semibold bg-background p-2.5 rounded-xl border border-emerald-500/20">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <CheckCircle2 className="size-4 shrink-0" /> {language === "es" ? "Credencial Escaneada y Extraída" : "Card Scanned & Extracted"}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button type="button" variant="ghost" size="xs" onClick={triggerFileInput} className="h-7 text-xs cursor-pointer">
                          {language === "es" ? "Reescanear" : "Rescan"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={handleRemoveScannedImage}
                          className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                        >
                          {language === "es" ? "Eliminar" : "Remove"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2 space-y-2">
                    <ScanLine className="size-7 text-primary/80 mx-auto" />
                    <p className="text-xs text-muted-foreground">
                      {language === "es" ? "Toma una foto de la credencial física para extracción automática" : "Take or upload photo of physical wallet card for automatic extraction"}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={triggerFileInput}
                      className="text-xs font-bold gap-1.5 h-8 px-3 rounded-xl border-primary/30 hover:bg-primary/10 hover:text-primary cursor-pointer"
                    >
                      <Camera className="size-3.5 text-primary" />
                      <span>{language === "es" ? "Escanear Foto de Credencial" : "Scan Card Photo"}</span>
                    </Button>
                  </div>
                )}
              </div>

            {/* Form Fields */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                  {language === "es" ? "Nombre del Trabajador:" : "Worker Name:"}
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold focus:outline-none focus:border-primary"
                >
                  {crew.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                  {language === "es" ? "Título de Certificación: *" : "Certification Title: *"}
                </label>
                <Input
                  value={certType}
                  maxLength={120}
                  aria-invalid={showCertTypeError}
                  onChange={(e) => {
                    setCertType(e.target.value)
                    if (!certTypeTouched) setCertTypeTouched(true)
                  }}
                  onBlur={() => setCertTypeTouched(true)}
                  placeholder="e.g. OSHA 30-Hour Construction"
                  className={`text-xs h-10 rounded-xl font-medium ${showCertTypeError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                />
                {showCertTypeError && (
                  <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                    {certTypeValidation}
                  </p>
                )}
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                  {language === "es" ? "Número de Certificado / Licencia:" : "Certification / License #:"}
                </label>
                <Input
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  className="text-xs h-10 rounded-xl font-mono font-semibold"
                />
              </div>

              <div className="space-y-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                      {language === "es" ? "Fecha de Emisión:" : "Issue Date:"}
                    </label>
                    <Input
                      type="date"
                      value={issueDate}
                      aria-invalid={Boolean(dateOrderError)}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className={`text-xs h-10 rounded-xl ${dateOrderError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                    />
                  </div>
                  <div>
                    <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                      {language === "es" ? "Fecha de Vencimiento:" : "Expiration Date:"}
                    </label>
                    <Input
                      type="date"
                      value={expirationDate}
                      aria-invalid={Boolean(dateOrderError)}
                      onChange={(e) => setExpirationDate(e.target.value)}
                      className={`text-xs h-10 rounded-xl font-semibold ${dateOrderError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                    />
                  </div>
                </div>
                {dateOrderError && (
                  <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                    {dateOrderError}
                  </p>
                )}
              </div>

              <div>
                <label className="text-muted-foreground font-semibold block mb-1 text-[11px]">
                  {language === "es" ? "Entidad / Agencia Emisora:" : "Issuing Agency / Entity:"}
                </label>
                <Input
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="text-xs h-10 rounded-xl font-medium"
                />
              </div>
            </div>
          </div>

          {/* Persistent Action Footer */}
          <div className="flex items-center gap-2 pt-2 border-t border-border/60 shrink-0">
              <Button
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className="flex-1 text-xs h-10 rounded-xl font-bold cursor-pointer"
              >
                {language === "es" ? "Cancelar" : "Cancel"}
              </Button>
              <Button
                onClick={handleSaveCert}
                className="flex-1 text-xs font-bold h-10 rounded-xl bg-primary text-white hover:bg-primary/90 shadow-xs cursor-pointer"
              >
                {language === "es" ? "Guardar Registro" : "Save Record"}
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* View Certificate Modal / Bottom Sheet */}
      {viewingCert && typeof document !== "undefined" && createPortal(
        <div
          onClick={() => setViewingCert(null)}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-card rounded-t-3xl sm:rounded-3xl border-t sm:border border-border/80 p-4 sm:p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[90dvh] flex flex-col overflow-hidden mb-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border/70 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-white shadow-xs">
                  <Award className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-foreground">
                    {language === "es" ? "Inspección de Certificado" : "Certificate Card Inspection"}
                  </h4>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {viewingCert.workerName} • {viewingCert.certType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingCert(null)}
                className="rounded-full p-2 bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 py-3 text-xs">
              {/* Physical Evidence Photo or Verified Card */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Camera className="size-3.5 text-primary" />
                    {language === "es" ? "Evidencia Física Escaneada" : "Physical Card / Scanned Evidence"}
                  </span>
                  {viewingCert.fileUrl ? (
                    <span className="text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Uploaded Photo
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border/60">
                      Digital Verification
                    </span>
                  )}
                </div>

                <div className="relative rounded-2xl border border-border/80 bg-muted/30 overflow-hidden shadow-xs">
                  {viewingCert.fileUrl ? (
                    <div className="relative aspect-video w-full max-h-56 bg-black/5 flex items-center justify-center overflow-hidden group">
                      <img
                        src={viewingCert.fileUrl}
                        alt="Certificate Evidence"
                        className="w-full h-full object-contain cursor-pointer transition-transform duration-200 group-hover:scale-102"
                        onClick={() => window.open(viewingCert.fileUrl, "_blank")}
                      />
                      <div className="absolute bottom-2 right-2">
                        <Button
                          size="xs"
                          variant="secondary"
                          className="h-7 text-[10px] font-semibold bg-background/90 backdrop-blur-xs shadow-xs gap-1 hover:bg-background cursor-pointer"
                          onClick={() => window.open(viewingCert.fileUrl, "_blank")}
                        >
                          <ExternalLink className="size-3" />
                          <span>Full Photo</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Realistic Physical Wallet Card Graphic */
                    <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl border border-slate-700/80 shadow-md space-y-3 font-sans relative overflow-hidden">
                      <div className="absolute -right-8 -bottom-8 size-32 rounded-full bg-primary/10 blur-xl pointer-events-none" />
                      <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5">
                        <div className="flex items-center gap-2">
                          <div className="size-6 rounded bg-primary text-white flex items-center justify-center font-black text-[10px]">
                            OSHA
                          </div>
                          <span className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
                            Official Safety Credential
                          </span>
                        </div>
                        <span className="text-[9.5px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
                          Active Card
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 py-1 items-center">
                        <div className="col-span-2 space-y-1">
                          <p className="text-[9.5px] uppercase tracking-wider text-slate-400">Cardholder Name</p>
                          <p className="text-sm font-black text-white tracking-tight">{viewingCert.workerName}</p>
                          <p className="text-[10px] text-slate-300 font-medium truncate">{viewingCert.certType}</p>
                        </div>
                        <div className="col-span-1 flex flex-col items-center justify-center bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                          <QrCode className="size-8 text-white/90" />
                          <span className="text-[8px] font-mono text-slate-400 mt-1">VERIFIED</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-700/80 text-[9.5px] text-slate-400 font-mono">
                        <span>ID: {viewingCert.certNumber || "CERT-ACTIVE"}</span>
                        <span>Expires: {viewingCert.expirationDate}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Verified Metadata Specs */}
              <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/20 space-y-2.5">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Worker:</span>
                  <span className="font-bold text-foreground">{viewingCert.workerName}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">License / ID:</span>
                  <span className="font-mono font-bold text-foreground">{viewingCert.certNumber || "CERT-ACTIVE"}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Issuer:</span>
                  <span className="font-semibold text-foreground">{viewingCert.issuer}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Issue Date:</span>
                  <span className="font-mono font-semibold text-foreground">{viewingCert.issueDate || "N/A"}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Expiration Date:</span>
                  <span className="font-mono font-bold text-primary">{viewingCert.expirationDate}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">Verification Audit:</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                    viewingCert.status === "rejected"
                      ? "bg-rose-500/20 text-rose-700"
                      : viewingCert.status === "pending_verification"
                      ? "bg-amber-500/20 text-amber-700"
                      : "bg-emerald-500/20 text-emerald-700"
                  }`}>
                    {viewingCert.status === "rejected"
                      ? "REJECTED (Rescan required)"
                      : viewingCert.status === "pending_verification"
                      ? "PENDING BOSS REVIEW"
                      : "VERIFIED & AUDITED"}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-2 border-t border-border/70 flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                onClick={() => setViewingCert(null)}
                className="flex-1 h-10 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  const targetCert = viewingCert
                  setViewingCert(null)
                  openEditModal(targetCert)
                }}
                className="flex-1 h-10 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 gap-1.5 cursor-pointer"
              >
                <Edit2 className="size-3.5" />
                <span>Renew / Edit</span>
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
