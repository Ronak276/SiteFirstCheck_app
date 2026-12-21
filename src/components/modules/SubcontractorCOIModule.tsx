import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { MOCK_SAVED_SUBCONTRACTORS } from "@/data/mockData"
import { coiService } from "@/services/coiService"
import { submissionsService } from "@/services/submissionsService"
import {
  getSubCoiExpiryStatus,
  getOnSiteJobNames,
  hasCurrentCoiOnFile,
  isSubOnSiteForJob,
  type OnSiteJobEntry,
  type SubCoiExpiryInfo,
} from "@/lib/subcontractorCoiUtils"
import {
  validateDescriptiveText,
  validateEmailAddress,
  validateLegalEntityName,
  validatePersonName,
  validatePhoneNumber,
} from "@/lib/utils"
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
  MapPin,
  Search,
  Plus,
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
  const [activeTab, setActiveTab] = React.useState<"vault" | "upload" | "request" | "onsite">(() => {
    if (!isBoss) {
      return requestedTab === "request" ? "request" : "onsite"
    }
    if (requestedTab === "upload" || requestedTab === "request" || requestedTab === "vault") {
      return requestedTab
    }
    return "vault"
  })
  const effectiveTab: "vault" | "upload" | "request" | "onsite" = isBoss
    ? activeTab === "onsite"
      ? "vault"
      : activeTab
    : activeTab === "request"
      ? "request"
      : "onsite"

  // Foreman On-Site Subcontractors state
  const [siteSearchQuery, setSiteSearchQuery] = React.useState("")
  const [togglingSubKey, setTogglingSubKey] = React.useState<string | null>(null)
  const [isAddWalkOnOpen, setIsAddWalkOnOpen] = React.useState(false)
  const [walkOnName, setWalkOnName] = React.useState("")
  const [walkOnTrade, setWalkOnTrade] = React.useState("")
  const [walkOnEmail, setWalkOnEmail] = React.useState("")

  const [subName, setSubName] = React.useState("")
  const [subNameTouched, setSubNameTouched] = React.useState(false)
  const [subContact, setSubContact] = React.useState("")
  const [subContactTouched, setSubContactTouched] = React.useState(false)
  const [subEmail, setSubEmail] = React.useState("")
  const [subEmailTouched, setSubEmailTouched] = React.useState(false)
  const [subPhone, setSubPhone] = React.useState("")
  const [subPhoneError, setSubPhoneError] = React.useState("")
  const [trade, setTrade] = React.useState("")
  const [tradeTouched, setTradeTouched] = React.useState(false)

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

  // Foreman merged directory: live COI vault records + saved subcontractors
  const foremanDirectory = React.useMemo(() => {
    interface DirectoryEntry {
      key: string
      name: string
      trade: string
      contact: string
      email: string
      phone: string
      submission: (typeof vaultRecords)[number] | null
      expiryInfo: SubCoiExpiryInfo
      hasCurrentCoi: boolean
      isOnSite: boolean
    }

    const byKey = new Map<string, DirectoryEntry>()

    vaultRecords.forEach((rec) => {
      const d = rec.data || {}
      const name = String(d.subcontractorName || rec.title || "").trim()
      if (!name) return
      const key = name.toLowerCase()
      const expiryInfo = getSubCoiExpiryStatus(d.policyExpDate, d.complianceStatus, d.documentUrl)
      byKey.set(key, {
        key,
        name,
        trade: String(d.trade || "Specialty Contractor"),
        contact: String(d.contactPerson || "Project Representative"),
        email: String(d.email || ""),
        phone: String(d.phone || ""),
        submission: rec,
        expiryInfo,
        hasCurrentCoi: hasCurrentCoiOnFile(expiryInfo),
        isOnSite: isSubOnSiteForJob(d, activeJob.id),
      })
    })

    subList.forEach((sub) => {
      const name = (sub.name || "").trim()
      if (!name) return
      const key = name.toLowerCase()
      if (byKey.has(key)) return
      const expiryInfo: SubCoiExpiryInfo = {
        state: "pending",
        label: "No COI on File",
        daysRemaining: null,
        badgeTone: "slate",
      }
      byKey.set(key, {
        key,
        name,
        trade: sub.trade || "Specialty Contractor",
        contact: sub.contact || "Project Representative",
        email: sub.email || "",
        phone: sub.phone || "",
        submission: null,
        expiryInfo,
        hasCurrentCoi: false,
        isOnSite: false,
      })
    })

    return Array.from(byKey.values()).sort((a, b) => {
      if (a.isOnSite !== b.isOnSite) return a.isOnSite ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  }, [vaultRecords, subList, activeJob.id])

  const filteredForemanDirectory = React.useMemo(() => {
    const q = siteSearchQuery.trim().toLowerCase()
    if (!q) return foremanDirectory
    return foremanDirectory.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.trade.toLowerCase().includes(q)
    )
  }, [foremanDirectory, siteSearchQuery])

  const foremanSiteStats = React.useMemo(() => {
    let onSite = 0
    let current = 0
    let missing = 0
    foremanDirectory.forEach((item) => {
      if (!item.isOnSite) return
      onSite += 1
      if (item.hasCurrentCoi) current += 1
      else missing += 1
    })
    return { onSite, current, missing }
  }, [foremanDirectory])

  const handleToggleOnSite = async (
    entry: (typeof foremanDirectory)[number],
    nextChecked: boolean
  ) => {
    if (!activeJob?.id) return
    setTogglingSubKey(entry.key)
    try {
      const nextEntry: OnSiteJobEntry = {
        jobSiteId: activeJob.id,
        jobSiteName: activeJob.name,
        markedOnSite: nextChecked,
        updatedBy: foremanName || "Superintendent",
        updatedAt: new Date().toISOString(),
      }

      if (entry.submission) {
        const prevMap = (entry.submission.data?.onSiteJobs || {}) as Record<string, OnSiteJobEntry>
        await updateSubmission(entry.submission.id, {
          data: {
            onSiteJobs: {
              ...prevMap,
              [activeJob.id]: nextEntry,
            },
          },
        })
      } else {
        await addSubmission({
          moduleType: "subcontractor_coi",
          title: `Subcontractor COI: ${entry.name}`,
          data: {
            subcontractorName: entry.name,
            contactPerson: entry.contact || "Project Representative",
            email: entry.email || "",
            phone: entry.phone || "",
            trade: entry.trade || "General Trade",
            projectName: activeJob.name,
            workflowType: "site_checkin",
            complianceStatus: "pending_broker",
            onSiteJobs: {
              [activeJob.id]: nextEntry,
            },
          },
          recipients: [bossEmail].filter(Boolean),
        })
      }

      showToast(
        nextChecked ? "Marked On Site" : "Marked Off Site",
        `${entry.name} ${nextChecked ? "is now marked on site at" : "removed from"} ${activeJob.name}.`,
        nextChecked && !entry.hasCurrentCoi ? "warning" : "success"
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not update On-Site status."
      showToast("Update Failed", msg, "error")
    } finally {
      setTogglingSubKey(null)
    }
  }

  const handleAddWalkOnSub = async () => {
    const nameErr = validateLegalEntityName(walkOnName, "Subcontractor Name")
    if (nameErr) {
      showToast("Invalid Name", nameErr, "warning")
      return
    }
    const walkOnEmailErr = validateEmailAddress(walkOnEmail, "Contact Email", "en", false)
    if (walkOnEmailErr) {
      showToast("Invalid Email", walkOnEmailErr, "warning")
      return
    }
    const cleanName = walkOnName.trim()
    const existing = foremanDirectory.find(
      (item) => item.key === cleanName.toLowerCase()
    )
    if (existing) {
      if (!existing.isOnSite) {
        await handleToggleOnSite(existing, true)
      } else {
        showToast("Already On Site", `${cleanName} is already marked on site.`, "info")
      }
      setWalkOnName("")
      setWalkOnTrade("")
      setWalkOnEmail("")
      setIsAddWalkOnOpen(false)
      return
    }

    setTogglingSubKey(cleanName.toLowerCase())
    try {
      const nextEntry: OnSiteJobEntry = {
        jobSiteId: activeJob.id,
        jobSiteName: activeJob.name,
        markedOnSite: true,
        updatedBy: foremanName || "Superintendent",
        updatedAt: new Date().toISOString(),
      }
      await addSubmission({
        moduleType: "subcontractor_coi",
        title: `Subcontractor COI: ${cleanName}`,
        data: {
          subcontractorName: cleanName,
          contactPerson: "Site Representative",
          email: walkOnEmail.trim(),
          phone: "",
          trade: walkOnTrade.trim() || "General Trade",
          projectName: activeJob.name,
          workflowType: "site_checkin",
          complianceStatus: "pending_broker",
          onSiteJobs: {
            [activeJob.id]: nextEntry,
          },
        },
        recipients: [bossEmail].filter(Boolean),
      })
      showToast(
        "Subcontractor Added On Site",
        `${cleanName} logged on site at ${activeJob.name} (No COI on file yet).`,
        "warning"
      )
      setWalkOnName("")
      setWalkOnTrade("")
      setWalkOnEmail("")
      setIsAddWalkOnOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to log subcontractor on site."
      showToast("Save Error", msg, "error")
    } finally {
      setTogglingSubKey(null)
    }
  }

  const handleRequestForEntry = (entry: (typeof foremanDirectory)[number]) => {
    setSubName(entry.name)
    setSubNameTouched(false)
    setSubContact(entry.contact)
    setSubContactTouched(false)
    setSubEmail(entry.email)
    setSubEmailTouched(false)
    setSubPhone(entry.phone)
    setSubPhoneError("")
    setTrade(entry.trade)
    setActiveTab("request")
  }

  const resetForm = () => {
    setSubName("")
    setSubNameTouched(false)
    setSubContact("")
    setSubContactTouched(false)
    setSubEmail("")
    setSubEmailTouched(false)
    setSubPhone("")
    setSubPhoneError("")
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
    setSubEmailTouched(false)
    setSubPhone(sub.phone)
    setSubPhoneError("")
    setTrade(sub.trade)
  }

  const handleEditOrRenewRecord = (rec: (typeof vaultRecords)[number]) => {
    const d = rec.data || {}
    setSubName(String(d.subcontractorName || rec.title || ""))
    setSubNameTouched(false)
    setSubContact(String(d.contactPerson || ""))
    setSubContactTouched(false)
    setSubEmail(String(d.email || ""))
    setSubEmailTouched(false)
    setSubPhone(String(d.phone || ""))
    setSubPhoneError("")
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
  const tradeValidation = validateDescriptiveText(
    trade,
    language === "es" ? "Oficio / Alcance de Trabajo" : "Trade / Scope of Work",
    language === "es" ? "es" : "en",
    2,
    false
  )
  const showTradeError =
    Boolean(tradeValidation) && (tradeTouched || trade.trim().length > 0)
  const subEmailFormatError = validateEmailAddress(
    subEmail,
    "Subcontractor Email",
    "en",
    activeTab === "request"
  )
  const showSubEmailError =
    Boolean(subEmailFormatError) && (subEmailTouched || subEmail.trim().length > 0)
  const walkOnEmailValidation = validateEmailAddress(walkOnEmail, "Contact Email", "en", false)

  const handleUploadCoiSubmit = async () => {
    if (!isBoss) return
    setSubNameTouched(true)
    setSubContactTouched(true)
    setTradeTouched(true)
    setSubEmailTouched(true)

    if (subNameValidation) {
      showToast("Invalid Legal Name", subNameValidation, "warning")
      return
    }
    if (subContactValidation) {
      showToast("Invalid Contact Person", subContactValidation, "warning")
      return
    }
    if (tradeValidation) {
      showToast("Invalid Trade / Scope of Work", tradeValidation, "warning")
      return
    }
    const uploadEmailErr = validateEmailAddress(subEmail, "Subcontractor Email", "en", false)
    if (uploadEmailErr) {
      showToast("Invalid Email", uploadEmailErr, "warning")
      return
    }
    const uploadPhoneErr = validatePhoneNumber(subPhone, "Phone Number", "en", false)
    if (uploadPhoneErr) {
      setSubPhoneError(uploadPhoneErr)
      showToast("Invalid Phone Number", uploadPhoneErr, "warning")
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

      const normalizedName = subName.trim().toLowerCase()
      const targetRecord = editingSubmissionId
        ? submissions.find((s) => s.id === editingSubmissionId)
        : vaultRecords.find(
            (r) =>
              String(r.data?.subcontractorName || r.title || "")
                .trim()
                .toLowerCase() === normalizedName
          )

      const preservedOnSiteJobs = targetRecord?.data?.onSiteJobs || undefined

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
        ...(preservedOnSiteJobs ? { onSiteJobs: preservedOnSiteJobs } : {}),
        requiredCoverages: {
          generalLiability: requireGL ? glLimit : "No",
          autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
          workersComp: requireWC ? "Statutory Limits" : "No",
          umbrella: requireUmbrella ? umbrellaLimit : "No",
          pollution: requirePollution ? "$2,000,000" : "No",
        },
      }

      if (targetRecord) {
        await updateSubmission(targetRecord.id, {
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
    setTradeTouched(true)
    setSubEmailTouched(true)
    if (subNameValidation) {
      showToast("Invalid Legal Name", subNameValidation, "warning")
      return
    }
    if (subContactValidation) {
      showToast("Invalid Contact Person", subContactValidation, "warning")
      return
    }
    if (tradeValidation) {
      showToast("Invalid Trade / Scope of Work", tradeValidation, "warning")
      return
    }
    const requestEmailErr = validateEmailAddress(subEmail, "Subcontractor Email", "en", true)
    if (requestEmailErr) {
      showToast("Invalid Email", requestEmailErr, "error")
      return
    }
    const requestPhoneErr = validatePhoneNumber(subPhone, "Phone Number", "en", false)
    if (requestPhoneErr) {
      setSubPhoneError(requestPhoneErr)
      showToast("Invalid Phone Number", requestPhoneErr, "warning")
      return
    }

    setIsSubmitting(true)
    try {
      const matchingRecord = vaultRecords.find(
        (r) =>
          String(r.data?.subcontractorName || r.title || "")
            .trim()
            .toLowerCase() === subName.trim().toLowerCase()
      )
      const preservedOnSiteJobs = matchingRecord?.data?.onSiteJobs || undefined

      const requestPayload = {
        subcontractorName: subName.trim(),
        contactPerson: subContact.trim() || "Project Representative",
        email: subEmail.trim(),
        phone: subPhone.trim(),
        trade: trade.trim() || "General Trade",
        projectName: activeJob.name,
        workflowType: "sub_request",
        complianceStatus: "pending_broker",
        ...(preservedOnSiteJobs ? { onSiteJobs: preservedOnSiteJobs } : {}),
        requiredCoverages: {
          generalLiability: requireGL ? glLimit : "No",
          autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
          workersComp: requireWC ? "Statutory Limits" : "No",
          umbrella: requireUmbrella ? umbrellaLimit : "No",
          pollution: requirePollution ? "$2,000,000" : "No",
        },
      }

      if (matchingRecord && !matchingRecord.data?.documentUrl) {
        await updateSubmission(matchingRecord.id, {
          title: `Subcontractor COI Collection: ${subName.trim()}`,
          data: requestPayload,
          recipients: [brokerEmail, subEmail.trim()].filter(Boolean),
        })
      } else {
        await addSubmission({
          moduleType: "subcontractor_coi",
          title: `Subcontractor COI Collection: ${subName.trim()}`,
          data: requestPayload,
          recipients: [brokerEmail, subEmail.trim()].filter(Boolean),
        })
      }
      showToast(
        "COI Request Dispatched",
        `Insurance requirements sent to ${subName.trim()} and logged to compliance vault.`,
        "success"
      )
      if (isBoss) {
        resetForm()
        setActiveTab("vault")
      } else {
        resetForm()
        setActiveTab("onsite")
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

        <Badge
          variant="outline"
          className={`text-[10px] font-bold ${
            isBoss ? "border-primary/30 text-primary" : "border-indigo-500/30 text-indigo-700"
          }`}
        >
          {isBoss ? (language === "es" ? "Modo Oficina" : "Office Staff Mode") : (language === "es" ? "Superintendente de Obra" : "Field Superintendent")}
        </Badge>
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
                {language === "es" ? "Cumplimiento Sub." : "Sub Compliance"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {isBoss
                ? (language === "es"
                  ? "Sube COIs de subcontratistas, controla vencimientos y recibe alertas de renovación."
                  : "Upload subcontractor COIs, track expiration dates, and receive renewal alerts.")
                : language === "es"
                  ? "Marque qué subcontratistas están en obra y verifique si tienen un COI vigente registrado."
                  : "Mark subcontractors on site and verify whether a current COI is on file."}
            </p>
          </div>
        </div>
      </div>

      {/* Role Tabs */}
      {isBoss ? (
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
            {language === "es" ? `Bóveda COI (${vaultRecords.length})` : `COI Vault (${vaultRecords.length})`}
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
            {editingSubmissionId ? (language === "es" ? "Renovar COI" : "Renew COI") : (language === "es" ? "Subir COI" : "Upload COI")}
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
            {language === "es" ? "Solicitar COI" : "Request COI"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("onsite")}
            className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer truncate ${
              effectiveTab === "onsite"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? `En Obra (${foremanSiteStats.onSite})` : `On-Site Subs (${foremanSiteStats.onSite})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("request")}
            className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer truncate ${
              effectiveTab === "request"
                ? "bg-card text-indigo-700 shadow-xs"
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
                const onSiteNames = getOnSiteJobNames(d)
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

                    {onSiteNames.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {onSiteNames.map((siteName) => (
                          <Badge
                            key={siteName}
                            variant="outline"
                            className="text-[9.5px] font-bold border-indigo-500/35 bg-indigo-500/10 text-indigo-700 gap-1"
                          >
                            <MapPin className="size-2.5" />
                            <span>On Site: {siteName}</span>
                          </Badge>
                        ))}
                      </div>
                    )}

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

      {/* ================= FOREMAN TAB 1: ON-SITE SUBS & COI CHECK ================= */}
      {!isBoss && effectiveTab === "onsite" && (
        <div className="space-y-3 animate-in fade-in duration-150">
          {/* Active Jobsite Header */}
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="size-4 text-indigo-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Active Jobsite
                </span>
                <p className="text-xs font-black text-foreground truncate">{activeJob.name}</p>
              </div>
            </div>
            <Button
              type="button"
              size="xs"
              variant={isAddWalkOnOpen ? "secondary" : "outline"}
              onClick={() => setIsAddWalkOnOpen((prev) => !prev)}
              className="text-[11px] font-bold gap-1 shrink-0 h-7.5 cursor-pointer"
            >
              <Plus className="size-3" />
              <span>Add Sub</span>
            </Button>
          </div>

          {/* Walk-On Subcontractor Quick Form */}
          {isAddWalkOnOpen && (
            <div className="rounded-2xl border border-primary/30 bg-card p-3.5 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black text-foreground">Log Subcontractor On Site</p>
                <span className="text-[10px] text-muted-foreground">Marks active for today</span>
              </div>
              <Input
                value={walkOnName}
                onChange={(e) => setWalkOnName(e.target.value)}
                placeholder="Subcontractor Legal Name *"
                className="text-xs h-9 rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  value={walkOnTrade}
                  onChange={(e) => setWalkOnTrade(e.target.value)}
                  placeholder="Trade (e.g. Electrical)"
                  className="text-xs h-9 rounded-xl"
                />
                <div>
                  <Input
                    type="email"
                    value={walkOnEmail}
                    aria-invalid={Boolean(walkOnEmailValidation)}
                    onChange={(e) => setWalkOnEmail(e.target.value)}
                    placeholder="Contact Email (optional)"
                    className={`text-xs h-9 rounded-xl ${walkOnEmailValidation ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                  />
                  {walkOnEmailValidation && (
                    <p role="alert" className="text-[10px] font-medium text-destructive mt-1 px-0.5">
                      {walkOnEmailValidation}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setIsAddWalkOnOpen(false)}
                  className="text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="xs"
                  onClick={handleAddWalkOnSub}
                  disabled={!walkOnName.trim() || togglingSubKey !== null}
                  className="text-xs font-bold cursor-pointer"
                >
                  Mark On Site
                </Button>
              </div>
            </div>
          )}

          {/* On-Site Summary Counters */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-indigo-600">{foremanSiteStats.onSite}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">On Site</div>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-emerald-600">{foremanSiteStats.current}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">Current COI</div>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-2.5 text-center">
              <div className="text-sm font-black text-rose-600">{foremanSiteStats.missing}</div>
              <div className="text-[10px] font-semibold text-muted-foreground">No / Expired COI</div>
            </div>
          </div>

          {foremanSiteStats.missing > 0 && (
            <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="size-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-black text-rose-900 dark:text-rose-200">
                  On-Site COI Attention Needed
                </p>
                <p className="text-[11px] text-rose-800/90 dark:text-rose-200/90">
                  {foremanSiteStats.missing} on-site subcontractor(s) on {activeJob.name} do not have a current COI on file. Tap Request COI or notify Office Staff.
                </p>
              </div>
            </div>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={siteSearchQuery}
              onChange={(e) => setSiteSearchQuery(e.target.value)}
              placeholder="Search subcontractors by name or trade..."
              className="pl-8 text-xs h-9.5 rounded-2xl bg-card border-border/80"
            />
          </div>

          {/* Subcontractors On-Site Checklist */}
          <div className="space-y-2.5">
            {filteredForemanDirectory.map((item) => {
              const d = item.submission?.data || {}
              const info = item.expiryInfo
              const badgeCls =
                info.badgeTone === "emerald"
                  ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/10"
                  : info.badgeTone === "amber"
                    ? "border-amber-500/40 text-amber-700 bg-amber-500/10"
                    : info.badgeTone === "rose"
                      ? "border-rose-500/40 text-rose-700 bg-rose-500/10"
                      : "border-border text-muted-foreground bg-muted"

              const cardHighlight = item.isOnSite
                ? item.hasCurrentCoi
                  ? "border-emerald-500/45 bg-emerald-500/[0.04]"
                  : "border-rose-500/45 bg-rose-500/[0.04]"
                : "border-border/80 bg-card"

              return (
                <div
                  key={item.key}
                  className={`rounded-2xl border p-3.5 space-y-2.5 shadow-2xs transition-all ${cardHighlight}`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-black text-foreground truncate">
                          {item.name}
                        </h4>
                        {item.isOnSite && (
                          <Badge className="text-[9px] font-bold bg-indigo-600 text-white px-1.5 py-0 h-4">
                            On Site
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {item.trade}
                        {d.policyExpDate ? ` • Exp: ${d.policyExpDate}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          On Site
                        </span>
                        <Switch
                          checked={item.isOnSite}
                          disabled={togglingSubKey === item.key}
                          onCheckedChange={(checked) => void handleToggleOnSite(item, checked)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/50">
                    <Badge variant="outline" className={`text-[9.5px] font-bold ${badgeCls}`}>
                      {info.label}
                    </Badge>

                    <div className="flex items-center gap-2">
                      {d.documentUrl && (
                        <a
                          href={String(d.documentUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold text-primary hover:underline px-2 py-1 rounded-lg bg-primary/10"
                        >
                          <ExternalLink className="size-3" />
                          <span>View COI</span>
                        </a>
                      )}
                      {!item.hasCurrentCoi && (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => handleRequestForEntry(item)}
                          className="text-[10.5px] font-bold gap-1 h-7 cursor-pointer"
                        >
                          <Send className="size-3" />
                          <span>Request COI</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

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
      )}

      {/* ================= SHARED SUBCONTRACTOR PICKER & ENTITY FORM (UPLOAD OR REQUEST) ================= */}
      {(effectiveTab === "upload" || effectiveTab === "request") && (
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
                {language === "es" ? "Entidad y Contacto del Subcontratista" : "Subcontractor Entity & Contact"}
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                  <Building className="size-3 text-muted-foreground" />
                  <span>{language === "es" ? "Nombre Legal del Subcontratista:" : "Subcontractor Business Legal Name:"}</span>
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
                    <span>{language === "es" ? "Persona de Contacto:" : "Contact Person:"}</span>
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
                    <span>{language === "es" ? "Oficio / Alcance de Trabajo:" : "Trade / Scope of Work:"}</span>
                  </label>
                  <Input
                    value={trade}
                    maxLength={120}
                    aria-invalid={showTradeError}
                    onChange={(e) => {
                      setTrade(e.target.value)
                      if (!tradeTouched) setTradeTouched(true)
                    }}
                    onBlur={() => setTradeTouched(true)}
                    className={`text-xs h-10 rounded-2xl border-border/80 ${showTradeError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                    placeholder="e.g. Core Drilling / Scaffolding"
                  />
                  {showTradeError && (
                    <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                      {tradeValidation}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <Mail className="size-3 text-muted-foreground" />
                    <span>{language === "es" ? "Correo del Subcontratista:" : "Subcontractor Email:"}</span>
                  </label>
                  <Input
                    type="email"
                    value={subEmail}
                    aria-invalid={showSubEmailError}
                    onChange={(e) => {
                      setSubEmail(e.target.value)
                      if (!subEmailTouched) setSubEmailTouched(true)
                    }}
                    onBlur={() => setSubEmailTouched(true)}
                    className={`text-xs h-10 rounded-2xl border-border/80 ${showSubEmailError ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                    placeholder="ken@sierracutting.com"
                  />
                  {showSubEmailError && (
                    <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                      {subEmailFormatError}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <PhoneCall className="size-3 text-muted-foreground" />
                    <span>{language === "es" ? "Teléfono:" : "Phone Number:"}</span>
                  </label>
                  <Input
                    type="tel"
                    inputMode="tel"
                    value={subPhone}
                    maxLength={20}
                    aria-invalid={Boolean(subPhoneError)}
                    onChange={(e) => {
                      const raw = e.target.value
                      const hasDisallowed = /[^0-9\s()+.-]/.test(raw)
                      const cleaned = raw.replace(/[^0-9\s()+.-]/g, "")
                      setSubPhone(cleaned)
                      if (hasDisallowed) {
                        setSubPhoneError(
                          "Only numeric digits and standard phone formatting are allowed."
                        )
                      } else {
                        setSubPhoneError(
                          cleaned.trim()
                            ? validatePhoneNumber(cleaned, "Phone Number", "en", false) || ""
                            : ""
                        )
                      }
                    }}
                    onBlur={() =>
                      setSubPhoneError(
                        subPhone.trim()
                          ? validatePhoneNumber(subPhone, "Phone Number", "en", false) || ""
                          : ""
                      )
                    }
                    className={`text-xs h-10 rounded-2xl border-border/80 ${
                      subPhoneError ? "border-destructive focus-visible:ring-destructive/30" : ""
                    }`}
                    placeholder="(909) 555-4478"
                  />
                  {subPhoneError && (
                    <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                      {subPhoneError}
                    </p>
                  )}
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
