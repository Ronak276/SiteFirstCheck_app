import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { MOCK_SAVED_SUBCONTRACTORS } from "@/data/mockData"
import { coiService } from "@/services/coiService"
import { submissionsService } from "@/services/submissionsService"
import { getSubCoiExpiryStatus } from "@/lib/subcontractorCoiUtils"
import { validateLegalEntityName, validatePersonName } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  ArrowLeft,
  Send,
  History,
  Shield,
  Building,
  User,
  Mail,
  PhoneCall,
  Wrench,
  UploadCloud,
  FileText,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
} from "lucide-react"

interface SavedSubOption {
  name: string
  contact: string
  email: string
  phone: string
  trade: string
  defaultLimits?: string
}

export function SubcontractorCOIModule() {
  const {
    closeModule,
    activeJob,
    role,
    submissions,
    brokerEmail,
    bossEmail,
    foremanName,
    addSubmission,
    updateSubmission,
    language,
    showToast,
  } = useApp()

  const [searchParams] = useSearchParams()
  const isBoss = role === "boss"
  const requestedTab = searchParams.get("tab")
  const [activeTab, setActiveTab] = React.useState<"vault" | "upload" | "request">(() => {
    if (!isBoss) return "request"
    if (requestedTab === "upload" || requestedTab === "request" || requestedTab === "vault") {
      return requestedTab
    }
    return "vault"
  })
  const effectiveTab: "vault" | "upload" | "request" = isBoss ? activeTab : "request"

  const [subName, setSubName] = React.useState("")
  const [subNameTouched, setSubNameTouched] = React.useState(false)
  const [subContact, setSubContact] = React.useState("")
  const [subContactTouched, setSubContactTouched] = React.useState(false)
  const [subEmail, setSubEmail] = React.useState("")
  const [subPhone, setSubPhone] = React.useState("")
  const [trade, setTrade] = React.useState("")

  // Office Staff COI Upload / Policy Fields (Boss Role)
  const [carrierName, setCarrierName] = React.useState("")
  const [policyNumber, setPolicyNumber] = React.useState("")
  const [policyExpDate, setPolicyExpDate] = React.useState("")
  const [coiFile, setCoiFile] = React.useState<File | null>(null)
  const [existingDocUrl, setExistingDocUrl] = React.useState<string | null>(null)
  const [editingSubmissionId, setEditingSubmissionId] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // Coverages Required
  const [requireGL, setRequireGL] = React.useState(true)
  const [glLimit] = React.useState("$1,000,000 / $2,000,000")
  const [requireAuto, setRequireAuto] = React.useState(true)
  const [requireWC, setRequireWC] = React.useState(true)
  const [requireUmbrella, setRequireUmbrella] = React.useState(true)
  const [umbrellaLimit] = React.useState("$5,000,000")
  const [requirePollution, setRequirePollution] = React.useState(false)

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [subList, setSubList] = React.useState<SavedSubOption[]>(MOCK_SAVED_SUBCONTRACTORS)

  React.useEffect(() => {
    let active = true
    async function loadLiveSubs() {
      try {
        const [subs, companySubs] = await Promise.all([
          submissionsService.fetchAll().catch(() => []),
          coiService.fetchSavedSubs().catch(() => []),
        ])
        const subCoiRecords = (subs || []).filter((s) => s.moduleType === "subcontractor_coi")
        const liveItems: SavedSubOption[] = subCoiRecords.map((r) => ({
          name: r.data?.subcontractorName || r.title.replace("Subcontractor COI Collection: ", ""),
          trade: r.data?.trade || "Trade Subcontractor",
          contact: r.data?.contactPerson || "Lead Representative",
          email: r.data?.email || "",
          phone: r.data?.phone || "",
          defaultLimits: "$1M / $2M GL • $1M Auto • Statutory WC",
        }))
        const combined = [...liveItems, ...(companySubs || []), ...MOCK_SAVED_SUBCONTRACTORS]
        const unique = combined.filter(
          (v, i, a) =>
            v.name && a.findIndex((t) => t.name.toLowerCase() === v.name.toLowerCase()) === i
        )
        if (active && unique.length > 0) setSubList(unique)
      } catch (err) {
        console.warn("[SubcontractorCOIModule] Could not load live subs:", err)
      }
    }
    void loadLiveSubs()
    return () => {
      active = false
    }
  }, [])

  // Live Boss COI Vault records from submissions (deduplicated keeping newest per subcontractor)
  const vaultRecords = React.useMemo(() => {
    const raw = submissions.filter((s) => s.moduleType === "subcontractor_coi")
    const seen = new Map<string, (typeof raw)[number]>()
    raw.forEach((rec) => {
      const key = String(rec.data?.subcontractorName || rec.title || rec.id)
        .trim()
        .toLowerCase()
      if (!seen.has(key)) seen.set(key, rec)
    })
    return Array.from(seen.values())
  }, [submissions])

  const vaultStats = React.useMemo(() => {
    let current = 0
    let expiring = 0
    let expired = 0
    let pending = 0
    vaultRecords.forEach((rec) => {
      const info = getSubCoiExpiryStatus(
        rec.data?.policyExpDate,
        rec.data?.complianceStatus,
        rec.data?.documentUrl
      )
      if (info.state === "current") current += 1
      else if (info.state === "expiring_soon") expiring += 1
      else if (info.state === "expired") expired += 1
      else pending += 1
    })
    return { current, expiring, expired, pending }
  }, [vaultRecords])

  const resetForm = () => {
    setSubName("")
    setSubNameTouched(false)
    setSubContact("")
    setSubContactTouched(false)
    setSubEmail("")
    setSubPhone("")
    setTrade("")
    setCarrierName("")
    setPolicyNumber("")
    setPolicyExpDate("")
    setCoiFile(null)
    setExistingDocUrl(null)
    setEditingSubmissionId(null)
  }

  const handleSelectSavedSub = (sub: SavedSubOption) => {
    setSubName(sub.name)
    setSubNameTouched(false)
    setSubContact(sub.contact)
    setSubContactTouched(false)
    setSubEmail(sub.email)
    setSubPhone(sub.phone)
    setTrade(sub.trade)
  }

  const handleEditOrRenewRecord = (rec: (typeof vaultRecords)[number]) => {
    const d = rec.data || {}
    setSubName(String(d.subcontractorName || rec.title || ""))
    setSubNameTouched(false)
    setSubContact(String(d.contactPerson || ""))
    setSubContactTouched(false)
    setSubEmail(String(d.email || ""))
    setSubPhone(String(d.phone || ""))
    setTrade(String(d.trade || ""))
    setCarrierName(String(d.carrierName || ""))
    setPolicyNumber(String(d.policyNumber || ""))
    setPolicyExpDate(String(d.policyExpDate || ""))
    setExistingDocUrl(d.documentUrl ? String(d.documentUrl) : null)
    setCoiFile(null)
    setEditingSubmissionId(rec.id)
    setActiveTab("upload")
  }

  const subNameValidation = validateLegalEntityName(subName, "Subcontractor Business Legal Name")
  const showSubNameError =
    Boolean(subNameValidation) && (subNameTouched || subName.trim().length > 0)
  const subContactValidation = validatePersonName(subContact, "Contact Person")
  const showSubContactError =
    Boolean(subContactValidation) && (subContactTouched || subContact.trim().length > 0)

  const handleUploadCoiSubmit = async () => {
    if (!isBoss) return
    setSubNameTouched(true)
    setSubContactTouched(true)

    if (subNameValidation) {
      showToast("Invalid Legal Name", subNameValidation, "warning")
      return
    }
    if (subContactValidation) {
      showToast("Invalid Contact Person", subContactValidation, "warning")
      return
    }
    if (!policyExpDate) {
      showToast("Expiration Date Required", "Please enter the COI policy expiration date.", "warning")
      return
    }
    if (!coiFile && !existingDocUrl) {
      showToast("COI Document Required", "Please attach the COI PDF or image file.", "warning")
      return
    }

    setIsSubmitting(true)
    try {
      let documentUrl = existingDocUrl || ""
      if (coiFile) {
        const uploadedUrl = await coiService.uploadSubcontractorCoiDoc(coiFile)
        if (!uploadedUrl) {
          showToast(
            "Upload Error",
            "Could not upload COI file to cloud storage. Check connection and retry.",
            "error"
          )
          setIsSubmitting(false)
          return
        }
        documentUrl = uploadedUrl
      }

      const payloadData = {
        subcontractorName: subName.trim(),
        contactPerson: subContact.trim() || "Project Representative",
        email: subEmail.trim(),
        phone: subPhone.trim(),
        trade: trade.trim() || "General Trade",
        projectName: activeJob.name,
        workflowType: "office_upload",
        complianceStatus: "verified",
        carrierName: carrierName.trim() || "Verified Carrier",
        policyNumber: policyNumber.trim(),
        policyExpDate,
        documentUrl,
        uploadedBy: foremanName || "Office Staff",
        uploadedAt: new Date().toISOString(),
        lastExpiryAlertState: null,
        requiredCoverages: {
          generalLiability: requireGL ? glLimit : "No",
          autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
          workersComp: requireWC ? "Statutory Limits" : "No",
          umbrella: requireUmbrella ? umbrellaLimit : "No",
          pollution: requirePollution ? "$2,000,000" : "No",
        },
      }

      if (editingSubmissionId) {
        await updateSubmission(editingSubmissionId, {
          title: `Subcontractor COI: ${subName.trim()}`,
          data: payloadData,
        })
        showToast(
          "COI Updated",
          `${subName.trim()} COI & expiration (${policyExpDate}) saved to vault.`,
          "success"
        )
      } else {
        await addSubmission({
          moduleType: "subcontractor_coi",
          title: `Subcontractor COI: ${subName.trim()}`,
          data: payloadData,
          recipients: [brokerEmail, bossEmail].filter(Boolean),
        })
        showToast(
          "COI Uploaded & Verified",
          `${subName.trim()} COI recorded (Expires ${policyExpDate}).`,
          "success"
        )
      }

      resetForm()
      setActiveTab("vault")
    } catch (err: unknown) {
      console.error("[SubcontractorCOIModule] Upload error:", err)
      const msg = err instanceof Error ? err.message : "Failed to save subcontractor COI."
      showToast("Save Error", msg, "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRequestSubmit = async () => {
    setSubNameTouched(true)
    setSubContactTouched(true)
    if (subNameValidation) {
      showToast("Invalid Legal Name", subNameValidation, "warning")
      return
    }
    if (subContactValidation) {
      showToast("Invalid Contact Person", subContactValidation, "warning")
      return
    }
    if (!subEmail.trim() || !subEmail.includes("@")) {
      showToast("Required Field", "Please provide a valid subcontractor email address.", "error")
      return
    }

    setIsSubmitting(true)
    try {
      await addSubmission({
        moduleType: "subcontractor_coi",
        title: `Subcontractor COI Collection: ${subName.trim()}`,
        data: {
          subcontractorName: subName.trim(),
          contactPerson: subContact.trim() || "Project Representative",
          email: subEmail.trim(),
          phone: subPhone.trim(),
          trade: trade.trim() || "General Trade",
          projectName: activeJob.name,
          workflowType: "sub_request",
          complianceStatus: "pending_broker",
          requiredCoverages: {
            generalLiability: requireGL ? glLimit : "No",
            autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
            workersComp: requireWC ? "Statutory Limits" : "No",
            umbrella: requireUmbrella ? umbrellaLimit : "No",
            pollution: requirePollution ? "$2,000,000" : "No",
          },
        },
        recipients: [brokerEmail, subEmail.trim()].filter(Boolean),
      })
      showToast(
        "COI Request Dispatched",
        `Insurance requirements sent to ${subName.trim()} and logged to compliance vault.`,
        "success"
      )
      if (isBoss) {
        resetForm()
        setActiveTab("vault")
      } else {
        closeModule()
      }
    } catch (err: unknown) {
      console.error("[SubcontractorCOIModule] Submit error:", err)
      const msg = err instanceof Error ? err.message : "Failed to submit COI request."
      showToast("Submission Error", msg, "error")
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

        {isBoss && (
          <Badge variant="outline" className="text-[10px] font-bold border-primary/30 text-primary">
            Office Staff Mode
          </Badge>
        )}
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500/15 via-indigo-500/5 to-card p-4 text-foreground shadow-2xs border border-indigo-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5">
            <Shield className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "COI de Subcontratista" : "Subcontractor COI"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-indigo-700 border-indigo-500/30 bg-indigo-500/5 shrink-0 font-bold">
                Sub Compliance
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {isBoss
                ? "Upload subcontractor COIs, track expiration dates, and receive renewal alerts."
                : language === "es"
                  ? "Recopile y verifique el cumplimiento del seguro de los subcontratistas antes de que inicien labores."
                  : "Collect and verify subcontractor insurance policy limits before workers arrive on deck."}
            </p>
          </div>
        </div>
      </div>

      {/* Boss Role Tabs */}
      {isBoss && (
        <div className="grid grid-cols-3 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer truncate ${
              effectiveTab === "vault"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            COI Vault ({vaultRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer truncate ${
              effectiveTab === "upload"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {editingSubmissionId ? "Renew COI" : "Upload COI"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("request")}
            className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer truncate ${
              effectiveTab === "request"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Request COI
          </button>
        </div>
      )}

      {/* ================= BOSS TAB 1: COI VAULT & EXPIRATION ALERTS ================= */}
      {isBoss && effectiveTab === "vault" && (
        <div className="space-y-3 animate-in fade-in duration-150">
          {(vaultStats.expired > 0 || vaultStats.expiring > 0) && (
            <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="size-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-black text-rose-900 dark:text-rose-200">
                  COI Renewal Action Required
                </p>
                <p className="text-[11px] text-rose-800/90 dark:text-rose-200/90">
                  {vaultStats.expired > 0 ? `${vaultStats.expired} expired` : ""}
                  {vaultStats.expired > 0 && vaultStats.expiring > 0 ? " • " : ""}
                  {vaultStats.expiring > 0 ? `${vaultStats.expiring} expiring within 30 days` : ""}. Upload updated certificates below.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-emerald-600">{vaultStats.current}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">Current COI</div>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-amber-600">{vaultStats.expiring}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">Expiring (30d)</div>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-rose-600">{vaultStats.expired}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">Expired</div>
            </div>
          </div>

          {vaultRecords.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border p-6 text-center space-y-2.5 bg-card">
              <FileText className="size-7 text-muted-foreground mx-auto opacity-60" />
              <p className="text-xs font-bold text-foreground">No Subcontractor COIs Recorded Yet</p>
              <p className="text-[11px] text-muted-foreground">
                Upload a subcontractor COI and set its expiration date to enable automatic renewal tracking.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  resetForm()
                  setActiveTab("upload")
                }}
                className="text-xs font-bold gap-1.5 cursor-pointer"
              >
                <UploadCloud className="size-3.5" />
                Upload First COI
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {vaultRecords.map((rec) => {
                const d = rec.data || {}
                const info = getSubCoiExpiryStatus(d.policyExpDate, d.complianceStatus, d.documentUrl)
                const badgeCls =
                  info.badgeTone === "emerald"
                    ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/10"
                    : info.badgeTone === "amber"
                      ? "border-amber-500/40 text-amber-700 bg-amber-500/10"
                      : info.badgeTone === "rose"
                        ? "border-rose-500/40 text-rose-700 bg-rose-500/10"
                        : "border-border text-muted-foreground bg-muted"

                return (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-border/80 bg-card p-3.5 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-black text-foreground truncate">
                          {d.subcontractorName || rec.title}
                        </h4>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {d.trade || "Specialty Contractor"}
                          {d.contactPerson ? ` • ${d.contactPerson}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className={`text-[9.5px] font-bold shrink-0 ${badgeCls}`}>
                        {info.label}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10.5px] bg-muted/30 p-2.5 rounded-xl border border-border/50">
                      <div className="truncate">
                        <span className="text-muted-foreground block text-[9.5px]">Carrier / Policy</span>
                        <span className="font-semibold text-foreground">
                          {d.carrierName || "—"} {d.policyNumber ? `• ${d.policyNumber}` : ""}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-muted-foreground block text-[9.5px]">Expiration Date</span>
                        <span className="font-mono font-bold text-foreground">
                          {d.policyExpDate || "Not Set"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      {d.documentUrl && (
                        <a
                          href={String(d.documentUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline px-2.5 py-1.5 rounded-lg bg-primary/10"
                        >
                          <ExternalLink className="size-3" />
                          <span>View COI</span>
                        </a>
                      )}
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => handleEditOrRenewRecord(rec)}
                        className="ml-auto text-[11px] font-bold gap-1 h-7.5 cursor-pointer"
                      >
                        <RefreshCw className="size-3" />
                        <span>{d.documentUrl ? "Renew / Update" : "Upload COI"}</span>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= SHARED SUBCONTRACTOR PICKER & ENTITY FORM (UPLOAD OR REQUEST) ================= */}
      {(!isBoss || effectiveTab !== "vault") && (
        <>
          {/* Quick Pick: Saved Subcontractors */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <History className="size-3.5 text-primary shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
                  Quick Pick: Saved Subcontractors
                </h3>
              </div>
              <span className="text-[10px] text-muted-foreground font-semibold">Tap to auto-fill</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {subList.map((sub, i) => {
                const isSelected = subName === sub.name
                return (
                  <div
                    key={i}
                    onClick={() => handleSelectSavedSub(sub)}
                    className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all shadow-2xs ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-xs ring-2 ring-primary/25"
                        : "border-border/80 bg-background hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-foreground truncate leading-tight">{sub.name}</p>
                        <p className="text-[10.5px] text-muted-foreground truncate mt-0.5">{sub.trade}</p>
                      </div>
                      {isSelected ? (
                        <Badge className="bg-primary text-white text-[9px] px-1.5 py-0 font-bold shrink-0">
                          Selected
                        </Badge>
                      ) : (
                        <span className="text-[10.5px] font-bold text-primary shrink-0">{sub.contact}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 1. Subcontractor Entity & Contact */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                1
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Subcontractor Entity & Contact
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                  <Building className="size-3 text-muted-foreground" />
                  <span>Subcontractor Business Legal Name:</span>
                </label>
                <Input
                  value={subName}
                  maxLength={120}
                  aria-invalid={showSubNameError}
                  onChange={(e) => {
                    setSubName(e.target.value)
                    if (!subNameTouched) setSubNameTouched(true)
                  }}
                  onBlur={() => setSubNameTouched(true)}
                  className={`text-xs h-10 rounded-2xl border-border/80 ${showSubNameError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                  placeholder="e.g. Sierra Environmental & Saw Cutting LLC"
                />
                {showSubNameError && (
                  <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                    {subNameValidation}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <User className="size-3 text-muted-foreground" />
                    <span>Contact Person:</span>
                  </label>
                  <Input
                    value={subContact}
                    maxLength={80}
                    aria-invalid={showSubContactError}
                    onChange={(e) => {
                      setSubContact(e.target.value)
                      if (!subContactTouched) setSubContactTouched(true)
                    }}
                    onBlur={() => setSubContactTouched(true)}
                    className={`text-xs h-10 rounded-2xl border-border/80 ${showSubContactError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                    placeholder="e.g. Ken Tanaka"
                  />
                  {showSubContactError && (
                    <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                      {subContactValidation}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <Wrench className="size-3 text-muted-foreground" />
                    <span>Trade / Scope of Work:</span>
                  </label>
                  <Input
                    value={trade}
                    onChange={(e) => setTrade(e.target.value)}
                    className="text-xs h-10 rounded-2xl border-border/80"
                    placeholder="e.g. Core Drilling / Scaffolding"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <Mail className="size-3 text-muted-foreground" />
                    <span>Subcontractor Email:</span>
                  </label>
                  <Input
                    type="email"
                    value={subEmail}
                    onChange={(e) => setSubEmail(e.target.value)}
                    className="text-xs h-10 rounded-2xl border-border/80"
                    placeholder="ken@sierracutting.com"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <PhoneCall className="size-3 text-muted-foreground" />
                    <span>Phone Number:</span>
                  </label>
                  <Input
                    value={subPhone}
                    onChange={(e) => setSubPhone(e.target.value)}
                    className="text-xs h-10 rounded-2xl border-border/80"
                    placeholder="(909) 555-4478"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* BOSS UPLOAD COI: Policy, Expiration & File Upload */}
          {isBoss && effectiveTab === "upload" && (
            <div className="rounded-3xl border border-primary/30 bg-card p-4 shadow-xs space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                  2
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  COI Document &amp; Expiration Date
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                    Insurance Carrier:
                  </label>
                  <Input
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    placeholder="e.g. Travelers / Liberty Mutual"
                    className="text-xs h-10 rounded-2xl border-border/80"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                    Policy Number:
                  </label>
                  <Input
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="e.g. GL-998120-26"
                    className="text-xs h-10 rounded-2xl border-border/80 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                  <Calendar className="size-3 text-primary" />
                  <span>Policy Expiration Date *:</span>
                </label>
                <Input
                  type="date"
                  value={policyExpDate}
                  onChange={(e) => setPolicyExpDate(e.target.value)}
                  className="text-xs h-10 rounded-2xl border-border/80"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  Certificate of Insurance (PDF or Photo) *:
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null
                    if (selected) setCoiFile(selected)
                    e.target.value = ""
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-4 rounded-2xl border-2 border-dashed border-primary/35 bg-primary/[0.03] hover:bg-primary/[0.07] transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center"
                >
                  {coiFile ? (
                    <>
                      <CheckCircle2 className="size-5 text-emerald-600" />
                      <span className="text-xs font-bold text-foreground">{coiFile.name}</span>
                      <span className="text-[10.5px] text-muted-foreground">Tap to replace file</span>
                    </>
                  ) : existingDocUrl ? (
                    <>
                      <FileText className="size-5 text-primary" />
                      <span className="text-xs font-bold text-foreground">Existing COI on file</span>
                      <span className="text-[10.5px] text-primary">Tap to upload a replacement PDF/photo</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="size-5 text-primary" />
                      <span className="text-xs font-bold text-foreground">Tap to Upload COI (PDF / Image)</span>
                      <span className="text-[10.5px] text-muted-foreground">ACORD 25 Certificate of Liability</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Coverage Limits Section */}
          <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
                  {isBoss && effectiveTab === "upload" ? "3" : "2"}
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
                  {isBoss && effectiveTab === "upload" ? "Verified Coverages" : "Required Insurance Limits"}
                </h3>
              </div>
              <Badge className="bg-indigo-500/15 text-indigo-800 border-indigo-500/30 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
                Jobsite Compliance
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-foreground text-xs leading-snug">Commercial General Liability (GL)</p>
                  <p className="text-[10.5px] text-muted-foreground">Each Occurrence / General Aggregate</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold text-foreground">{glLimit}</span>
                  <Switch checked={requireGL} onCheckedChange={setRequireGL} />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-foreground text-xs leading-snug">Commercial Auto Liability</p>
                  <p className="text-[10.5px] text-muted-foreground">Combined Single Limit (Any Auto)</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold text-foreground">$1,000,000</span>
                  <Switch checked={requireAuto} onCheckedChange={setRequireAuto} />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-foreground text-xs leading-snug">Workers' Compensation &amp; Employer's Liability</p>
                  <p className="text-[10.5px] text-muted-foreground">Statutory Limits + $1,000,000 EL</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold text-foreground">Statutory</span>
                  <Switch checked={requireWC} onCheckedChange={setRequireWC} />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-foreground text-xs leading-snug">Commercial Umbrella / Excess Liability</p>
                  <p className="text-[10.5px] text-muted-foreground">Over underlying GL, Auto &amp; WC</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold text-foreground">{umbrellaLimit}</span>
                  <Switch checked={requireUmbrella} onCheckedChange={setRequireUmbrella} />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-foreground text-xs leading-snug">Contractor's Pollution Liability (CPL)</p>
                  <p className="text-[10.5px] text-muted-foreground">Environmental / abatement work</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[11px] font-bold text-foreground">$2,000,000</span>
                  <Switch checked={requirePollution} onCheckedChange={setRequirePollution} />
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="space-y-2.5 pt-1">
            {isBoss && effectiveTab === "upload" ? (
              <Button
                type="button"
                onClick={handleUploadCoiSubmit}
                disabled={
                  isSubmitting ||
                  !subName.trim() ||
                  Boolean(subNameValidation) ||
                  Boolean(subContactValidation) ||
                  !policyExpDate ||
                  (!coiFile && !existingDocUrl)
                }
                className="w-full h-12 text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
              >
                <UploadCloud className="size-4" />
                <span>
                  {isSubmitting
                    ? "Uploading & Saving COI..."
                    : editingSubmissionId
                      ? "Save Renewed COI & Expiration Date"
                      : "Save COI & Expiration Date"}
                </span>
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleRequestSubmit}
                disabled={
                  isSubmitting ||
                  !subName.trim() ||
                  Boolean(subNameValidation) ||
                  Boolean(subContactValidation)
                }
                className="w-full h-12 text-xs font-black bg-gradient-to-r from-indigo-600 to-primary hover:from-indigo-700 hover:to-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
              >
                <Send className="size-4" />
                <span>{isSubmitting ? "Alerting Team..." : "Alert Back-Office & Request Sub Insurance"}</span>
              </Button>
            )}

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-center justify-between text-muted-foreground">
              <span className="flex items-center gap-1.5 text-[11px] font-medium">
                <Shield className="size-3.5 text-indigo-600" />
                Cloud COI Vault
              </span>
              <span className="text-[10px] font-mono font-bold text-foreground">
                No location access required
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
