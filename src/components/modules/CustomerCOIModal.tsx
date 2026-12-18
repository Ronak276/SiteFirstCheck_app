import React, { useState } from "react"
import { useApp } from "@/context/AppContext"
import { coiService } from "@/services/coiService"
import { validateLegalEntityName } from "@/lib/utils"
import { downloadAcord25Pdf } from "@/lib/acord25Generator"
import type { CoiRequestRecord } from "@/types"
import {
  FileCheck2,
  Building2,
  MapPin,
  Mail,
  Users,
  AlertTriangle,
  Clock,
  Send,
  Loader2,
  FileText,
  X,
  Plus,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"

interface CustomerCOIModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export const CustomerCOIModal: React.FC<CustomerCOIModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { activeJob, foremanName, showToast, bossEmail, language } = useApp()
  const isEs = language === "es"

  // Form State
  const [holderName, setHolderName] = useState(activeJob?.gcCompany || "")
  const [holderNameTouched, setHolderNameTouched] = useState(false)
  const [holderAddress, setHolderAddress] = useState(
    activeJob?.cityStateZip ? `${activeJob.address}, ${activeJob.cityStateZip}` : ""
  )
  const [holderContactName, setHolderContactName] = useState(activeJob?.gcContact || "")
  const [holderEmail, setHolderEmail] = useState(activeJob?.gcEmail || "")
  const [ccList, setCcList] = useState<string[]>([bossEmail].filter(Boolean))
  const [newCcEmail, setNewCcEmail] = useState("")

  // Coverages Requested
  const [gl, setGl] = useState(true)
  const [wc, setWc] = useState(true)
  const [auto, setAuto] = useState(true)
  const [umbrella, setUmbrella] = useState(true)

  // Endorsements
  const [additionalInsured, setAdditionalInsured] = useState(true)
  const [waiverSubrogation, setWaiverSubrogation] = useState(true)
  const [primaryNonContributory, setPrimaryNonContributory] = useState(true)

  const [urgency, setUrgency] = useState<"normal" | "crew_stopped">("normal")
  const [notes, setNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Recent requests view
  const [activeTab, setActiveTab] = useState<"request" | "history">("request")
  const [historyList, setHistoryList] = useState<CoiRequestRecord[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)

  if (!isOpen) return null

  const handleAddCc = () => {
    if (!newCcEmail || !newCcEmail.includes("@")) {
      showToast("Invalid Email", "Please enter a valid email address to add to CC", "warning")
      return
    }
    if (ccList.includes(newCcEmail)) {
      setNewCcEmail("")
      return
    }
    setCcList([...ccList, newCcEmail.trim()])
    setNewCcEmail("")
  }

  const handleRemoveCc = (email: string) => {
    setCcList(ccList.filter((e) => e !== email))
  }

  const loadHistory = async () => {
    setIsLoadingHistory(true)
    const data = await coiService.fetchRequests(activeJob?.id)
    setHistoryList(data)
    setIsLoadingHistory(false)
  }

  const holderNameValidation = validateLegalEntityName(holderName)
  const showHolderNameError =
    Boolean(holderNameValidation) && (holderNameTouched || holderName.trim().length > 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setHolderNameTouched(true)

    if (holderNameValidation) {
      showToast("Invalid Legal Name", holderNameValidation, "warning")
      return
    }
    if (!holderEmail.trim() || !holderEmail.includes("@")) {
      showToast("Valid Email Required", "Please enter a valid email for the Certificate Holder.", "error")
      return
    }

    setIsSubmitting(true)

    try {
      await coiService.submitRequest({
        companyName: activeJob?.companyName || "Titan Concrete & Masonry Contractors LLC",
        jobSiteId: activeJob?.id || "TST-2026-TEST",
        jobSiteName: activeJob?.name || "Active Jobsite",
        jobNumber: activeJob?.jobNumber || "TST-2026",
        requestedByName: foremanName || "Rohan",
        requestedByRole: "foreman",
        holderName: holderName.trim(),
        holderAddress: holderAddress.trim() || "Jobsite Field Headquarters",
        holderContactName: holderContactName.trim(),
        holderEmail: holderEmail.trim(),
        ccEmails: ccList,
        coverages: {
          gl,
          wc,
          auto,
          umbrella,
          glLimit: "$1M Occ / $2M Agg",
          autoLimit: "$1M CSL",
          umbrellaLimit: "$5M Excess",
          wcLimit: "$1M Statutory",
        },
        endorsements: {
          additionalInsured,
          waiverSubrogation,
          primaryNonContributory,
        },
        urgency,
        notes: notes.trim(),
      })

      showToast(
        "COI Request Transmitted",
        `Sent to Underwriter Queue. Certificate Holder: ${holderName}`,
        "success"
      )

      if (onSuccess) onSuccess()
      onClose()
    } catch (err: any) {
      console.error("[CustomerCOIModal] Error submitting:", err)
      showToast("Submission Error", err?.message || "Could not submit request", "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-5 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileCheck2 className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">
                  {isEs ? "Solicitud de Certificado COI" : "Customer COI Request"}
                </h3>
                <Badge variant="outline" className="text-[9.5px] font-mono border-primary/30 text-primary">
                  ACORD 25
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isEs ? "Emitir certificado de seguro para Contratista General / Cliente" : "Issue certificate of insurance for General Contractor / Client"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="size-8 rounded-full bg-muted/50 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="grid grid-cols-2 p-1 my-3 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("request")}
            className={`py-1.5 rounded-lg text-center transition-all ${
              activeTab === "request"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {isEs ? "Nueva Solicitud Saliente" : "New Outgoing Request"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("history")
              loadHistory()
            }}
            className={`py-1.5 rounded-lg text-center transition-all ${
              activeTab === "history"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {isEs ? "Certificados de Obra" : "Site Certificates"}
          </button>
        </div>

        {activeTab === "request" ? (
          <form onSubmit={handleSubmit} className="overflow-y-auto space-y-4 pr-1 flex-1">
            {/* Auto-filled Jobsite Bar */}
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-primary" /> {activeJob?.name}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  Job #{activeJob?.jobNumber || "TST-2026"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isEs ? "Solicitante:" : "Requester:"} <span className="font-semibold text-foreground">{foremanName} ({isEs ? "Capataz" : "Foreman"})</span>
              </p>
            </div>

            {/* Urgency Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">{isEs ? "Nivel de Urgencia" : "Urgency Level"}</label>
              <div className="grid grid-cols-2 gap-2">
                <div
                  onClick={() => setUrgency("normal")}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center gap-2 ${
                    urgency === "normal"
                      ? "border-primary bg-primary/10 font-bold text-foreground"
                      : "border-border bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <Clock className="size-3.5 text-primary" />
                  <div>
                    <div>{isEs ? "Estándar" : "Standard"}</div>
                    <div className="text-[10px] font-normal opacity-70">{isEs ? "Plazo 24-48h" : "24-48h Turnaround"}</div>
                  </div>
                </div>

                <div
                  onClick={() => setUrgency("crew_stopped")}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center gap-2 ${
                    urgency === "crew_stopped"
                      ? "border-red-500 bg-red-500/10 font-bold text-red-700 dark:text-red-400"
                      : "border-border bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <AlertTriangle className="size-3.5 text-red-600" />
                  <div>
                    <div>{isEs ? "🚨 Cuadrilla Detenida" : "🚨 Crew Stopped"}</div>
                    <div className="text-[10px] font-normal opacity-70">{isEs ? "Prioridad Urgente 2h" : "Urgent 2h Priority"}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Certificate Holder Fields */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground flex items-center gap-1">
                  {isEs ? "Titular del Certificado (Empresa / Contratista) *" : "Certificate Holder (Company / GC Name) *"}
                </label>
                <Input
                  required
                  maxLength={120}
                  aria-invalid={showHolderNameError}
                  placeholder="e.g. Turner Construction Company"
                  value={holderName}
                  onChange={(e) => {
                    setHolderName(e.target.value)
                    if (!holderNameTouched) setHolderNameTouched(true)
                  }}
                  onBlur={() => setHolderNameTouched(true)}
                  className={`text-xs h-9 ${showHolderNameError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                />
                {showHolderNameError && (
                  <p role="alert" className="text-[11px] font-medium text-destructive">
                    {holderNameValidation}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <MapPin className="size-3 text-muted-foreground" /> {isEs ? "Dirección Postal del Titular" : "Holder Mailing Address"}
                </label>
                <Input
                  placeholder="e.g. 200 S Flower St, Suite 1400, Los Angeles, CA 90012"
                  value={holderAddress}
                  onChange={(e) => setHolderAddress(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">
                    {isEs ? "Persona de Atención" : "Attention Person"}
                  </label>
                  <Input
                    placeholder="e.g. Mark Miller, PM"
                    value={holderContactName}
                    onChange={(e) => setHolderContactName(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Mail className="size-3 text-primary" /> {isEs ? "Correo de Entrega *" : "Delivery Email *"}
                  </label>
                  <Input
                    required
                    type="email"
                    placeholder="gc-pm@turner.com"
                    value={holderEmail}
                    onChange={(e) => setHolderEmail(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
              </div>
            </div>

            {/* CC List */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Users className="size-3 text-muted-foreground" /> {isEs ? "Destinatarios CC" : "CC Recipients (Will also receive certificate)"}
              </label>
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Add superintendent or PM email..."
                  value={newCcEmail}
                  onChange={(e) => setNewCcEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCc()
                    }
                  }}
                  className="text-xs h-8 flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddCc}
                  className="h-8 text-xs gap-1"
                >
                  <Plus className="size-3" /> {isEs ? "Agregar" : "Add"}
                </Button>
              </div>

              {ccList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ccList.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 text-[10.5px] bg-muted px-2 py-0.5 rounded-md font-mono"
                    >
                      {email}
                      <button
                        type="button"
                        onClick={() => handleRemoveCc(email)}
                        className="text-muted-foreground hover:text-red-500"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Coverage Checkboxes */}
            <div className="space-y-2 p-3 rounded-2xl border border-border/80 bg-muted/20">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> {isEs ? "Coberturas Requeridas ($1M/$2M/$5M)" : "Required Coverages ($1M/$2M/$5M Standard)"}
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gl}
                    onChange={(e) => setGl(e.target.checked)}
                    className="rounded text-primary focus:ring-primary size-3.5"
                  />
                  <span>General Liability ($1M/$2M)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={auto}
                    onChange={(e) => setAuto(e.target.checked)}
                    className="rounded text-primary focus:ring-primary size-3.5"
                  />
                  <span>Auto Liability ($1M CSL)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={umbrella}
                    onChange={(e) => setUmbrella(e.target.checked)}
                    className="rounded text-primary focus:ring-primary size-3.5"
                  />
                  <span>Umbrella / Excess ($5M)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wc}
                    onChange={(e) => setWc(e.target.checked)}
                    className="rounded text-primary focus:ring-primary size-3.5"
                  />
                  <span>Workers' Comp ($1M)</span>
                </label>
              </div>

              {/* Special Endorsements */}
              <div className="pt-2 border-t border-border/60 text-[11px] space-y-1.5">
                <span className="font-semibold text-muted-foreground block">
                  Mandatory Legal Endorsements (Auto-included):
                </span>
                <div className="flex flex-col gap-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={additionalInsured}
                      onChange={(e) => setAdditionalInsured(e.target.checked)}
                      className="rounded size-3 text-primary"
                    />
                    <span>Additional Insured (CG 20 10 / CG 20 37)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waiverSubrogation}
                      onChange={(e) => setWaiverSubrogation(e.target.checked)}
                      className="rounded size-3 text-primary"
                    />
                    <span>Waiver of Subrogation</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={primaryNonContributory}
                      onChange={(e) => setPrimaryNonContributory(e.target.checked)}
                      className="rounded size-3 text-primary"
                    />
                    <span>Primary & Non-Contributory</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Special Contract Wording or Instructions
              </label>
              <Textarea
                placeholder="e.g. GC requires specific job name mentioned on the certificate..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs h-16 resize-none"
              />
            </div>

            {/* Submit Bar */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
                {isEs ? "Cancelar" : "Cancel"}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="text-xs gap-1.5 font-bold bg-primary text-white shadow-md"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    {isEs ? "Enviando..." : "Transmitting..."}
                  </>
                ) : (
                  <>
                    <Send className="size-3.5" />
                    {isEs ? "Enviar Solicitud de COI" : "Transmit to Underwriter Queue"}
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          /* History Tab */
          <div className="overflow-y-auto space-y-3 flex-1 pr-1">
            {isLoadingHistory ? (
              <div className="p-8 text-center space-y-2">
                <Loader2 className="size-6 animate-spin mx-auto text-primary" />
                <p className="text-xs text-muted-foreground">Loading site certificates...</p>
              </div>
            ) : historyList.length === 0 ? (
              <div className="p-8 text-center space-y-2 border border-dashed rounded-2xl border-border">
                <FileText className="size-8 mx-auto text-muted-foreground opacity-50" />
                <p className="text-xs font-bold text-foreground">{isEs ? "Sin Solicitudes COI en esta Obra" : "No COI Requests for this Site"}</p>
                <p className="text-[11px] text-muted-foreground">
                  {isEs ? 'Toca "Nueva Solicitud Saliente" arriba para solicitar un certificado ACORD 25.' : 'Tap "New Outgoing Request" above to request an ACORD 25 certificate.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {historyList.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-2xl border border-border/70 bg-card space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-foreground">
                          {req.holderName}
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          {req.holderAddress}
                        </p>
                      </div>
                      {req.status === "issued" ? (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-md font-mono flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="size-3" />
                          Issued & Active
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 rounded-md font-mono flex items-center gap-1 shrink-0">
                          <Clock className="size-3" />
                          Pending Underwriter
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                      <span>Recipient: {req.holderEmail}</span>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => downloadAcord25Pdf(req)}
                        className="h-7 text-[11px] gap-1 font-semibold text-primary border-primary/30"
                      >
                        <FileText className="size-3" />
                        View ACORD 25 PDF
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

