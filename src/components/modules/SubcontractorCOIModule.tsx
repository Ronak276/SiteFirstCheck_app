import * as React from "react"
import { useApp } from "@/context/AppContext"
// import { MOCK_SAVED_SUBCONTRACTORS } from "@/data/mockData"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { geminiService, type ExtractedCoiData } from "@/services/geminiService"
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
  CheckCircle2,
  FileCheck,
  Zap,
  Camera,
  Upload,
  AlertTriangle,
  Clock,
  Sparkles,
  RefreshCw,
  Eye,
  Check,
  X,
} from "lucide-react"

import { coiService } from "@/services/coiService"

const firstNum = (s?: string | null) =>
  Number((s?.match(/[\d,]+(\.\d+)?/)?.[0] ?? "").replace(/,/g, "")) || 0

export function SubcontractorCOIModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    addSubmission,
    submissions,
    language,
    showToast,
  } = useApp()

  // 1. Subcontractor Info
  const [subName, setSubName] = React.useState("")
  const [subContact, setSubContact] = React.useState("")
  const [subEmail, setSubEmail] = React.useState("")
  const [subPhone, setSubPhone] = React.useState("")
  const [trade, setTrade] = React.useState("")

  // 2. 5 Coverage Pillars Required
  const [requireGL, setRequireGL] = React.useState(true)
  const [glLimit, setGlLimit] = React.useState("$1,000,000 / $2,000,000")
  const [requireAuto, setRequireAuto] = React.useState(true)
  const [requireWC, setRequireWC] = React.useState(true)
  const [requireUmbrella, setRequireUmbrella] = React.useState(true)
  const [umbrellaLimit, setUmbrellaLimit] = React.useState("$5,000,000")
  const [requirePollution, setRequirePollution] = React.useState(false)

  // 3. Workflow Selection: "request_coi" (Dispatch to Broker) vs "upload_verify" (On-Site Scan)
  const [workflowType, setWorkflowType] = React.useState<"request_coi" | "upload_verify">("request_coi")

  // Upload & Verify Flow State
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)
  const [isScanning, setIsScanning] = React.useState(false)
  const [scannedImage, setScannedImage] = React.useState<string | null>(null)
  const [policyExpDate, setPolicyExpDate] = React.useState("")
  const [carrierName, setCarrierName] = React.useState("")
  const [policyNumber, setPolicyNumber] = React.useState("")
  const [hasScanned, setHasScanned] = React.useState(false)
  const [parsedData, setParsedData] = React.useState<ExtractedCoiData | null>(null)

  // const [isSubmitting, setIsSubmitting] = React.useState(false)
    const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [savedSubs, setSavedSubs] = React.useState<
    { name: string; trade: string; contact: string; phone: string; email: string }[]
  >([])
  React.useEffect(() => {
    coiService.fetchSavedSubs().then(setSavedSubs).catch(() => showToast("Error", "Could not load saved subcontractors.", "error"))
  }, [])

  // Check compliance status dynamically
  const complianceEvaluation = React.useMemo(() => {
    if (workflowType === "request_coi") {
      return { status: "pending_request", label: "Request Awaiting Broker Submission", isGreen: false, isAmber: true, isRed: false }
    }
    if (!hasScanned) {
      return { status: "needs_upload", label: "Document Required for Verification", isGreen: false, isAmber: true, isRed: false }
    }

    const deficiencies: string[] = []
    if (requireGL && firstNum(parsedData?.glOccurrenceLimit) < firstNum(glLimit)) deficiencies.push("GL below minimum")
    if (requireUmbrella && firstNum(parsedData?.umbrellaLimit) < firstNum(umbrellaLimit)) deficiencies.push("Umbrella below minimum")
    if (deficiencies.length) {
      return { status: "deficient", label: `Deficient: ${deficiencies.join(", ")}`, isGreen: false, isAmber: false, isRed: true, deficiencies }
    }

    // Check expiration date
    if (policyExpDate) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const exp = new Date(policyExpDate)
      exp.setHours(0, 0, 0, 0)
      const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

      if (diffDays < 0) {
        return { status: "expired", label: "Deficient: Certificate is Expired", isGreen: false, isAmber: false, isRed: true, days: diffDays }
      }
      if (diffDays <= 30) {
        return { status: "expiring_soon", label: `Expiring Soon (${diffDays} days left)`, isGreen: false, isAmber: true, isRed: false, days: diffDays }
      }
    }

    return { status: "valid", label: "Verified & Compliant (Green Signal)", isGreen: true, isAmber: false, isRed: false }
  // }, [workflowType, hasScanned, policyExpDate])
    }, [workflowType, hasScanned, policyExpDate, parsedData, requireGL, glLimit, requireUmbrella, umbrellaLimit])

  const handleSelectSavedSub = (sub: (typeof savedSubs)[0]) => {
    setSubName(sub.name)
    setSubContact(sub.contact)
    setSubEmail(sub.email)
    setSubPhone(sub.phone)
    setTrade(sub.trade)
  }

    const coiStatusOf = (name: string) => {
    const latest = submissions.find(
      (s) =>
        s.moduleType === "subcontractor_coi" &&
        (s.data as any)?.subcontractorName?.toLowerCase() === name.toLowerCase()
    )
    if (!latest) return null
    const d = latest.data as any
    if (d.complianceStatus === "verified" && d.policyExpDate && new Date(d.policyExpDate) < new Date()) return "deficient"
    return d.complianceStatus as string
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // const file = e.target.files?.[0]
    // if (!file) return
        const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setIsScanning(true)
    const reader = new FileReader()
    reader.onload = async () => {
      const base64 = reader.result as string
      setScannedImage(base64)

      try {
        if (geminiService.isAvailable()) {
          const result = await geminiService.extractCoiFromImage(base64)
          if (result) {
            setParsedData(result)
            if (result.insuredName && !subName) setSubName(result.insuredName)
            if (result.expirationDate) setPolicyExpDate(result.expirationDate)
            if (result.carrierName) setCarrierName(result.carrierName)
            if (result.policyNumber) setPolicyNumber(result.policyNumber)
            // if (result.glOccurrenceLimit) setGlLimit(result.glOccurrenceLimit)
            // if (result.umbrellaLimit) setUmbrellaLimit(result.umbrellaLimit)
            setHasScanned(true)
            setIsScanning(false)
            showToast("AI Extraction Complete", "ACORD 25 parsed. Expiration & limits checked.", "success")
            return
          }
        }
      } catch (err) {
        console.warn("[SubcontractorCOIModule] OCR error:", err)
      }

      // Fallback preview
      // const nextYear = new Date()
      // nextYear.setFullYear(nextYear.getFullYear() + 1)
      // setPolicyExpDate(nextYear.toISOString().split("T")[0])
      // setCarrierName("Travelers Property Casualty")
      // setPolicyNumber("ACORD-CA-" + Math.floor(100000 + Math.random() * 900000))
      // setHasScanned(true)
      // setIsScanning(false)
            setHasScanned(false)
      setIsScanning(false)
      showToast("Scan Failed", "Could not read the certificate. Retake the photo.", "error")
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    if (!subName.trim()) {
      showToast("Required Field", "Please select or enter the subcontractor company name.", "error")
      return
    }

    if (workflowType === "request_coi" && (!subEmail.trim() || !subEmail.includes("@"))) {
      showToast("Required Field", "Please provide a valid subcontractor email address.", "error")
      return
    }

    if (workflowType === "upload_verify" && !hasScanned) {
      showToast("Document Required", "Please upload or capture the COI document photo.", "error")
      return
    }

    setIsSubmitting(true)
    try {
      // const isGreen = complianceEvaluation.isGreen
            const isGreen = complianceEvaluation.isGreen
      const docPath = scannedImage ? await coiService.uploadScan(scannedImage) : null

      await addSubmission({
        moduleType: "subcontractor_coi",
        title: `Subcontractor COI: ${subName.trim()} (${workflowType === "request_coi" ? "Request" : isGreen ? "Verified" : "Deficient"})`,
        data: {
          subcontractorName: subName.trim(),
          contactPerson: subContact.trim() || "Project Representative",
          email: subEmail.trim(),
          phone: subPhone.trim(),
          trade: trade.trim() || "General Trade",
          projectName: activeJob.name,
          workflowType,
          complianceStatus: workflowType === "request_coi" ? "pending_broker" : isGreen ? "verified" : "deficient",
          isGreenSignal: isGreen,
            // documentUrl: scannedImage,
            // policyNumber: policyNumber || "POL-" + Math.floor(10000 + Math.random() * 90000),
            // carrierName: carrierName || "Standard Carrier",
            // policyExpDate: policyExpDate || "2027-12-31",
                      documentUrl: docPath,
          policyNumber: policyNumber || null,
          carrierName: carrierName || null,
          policyExpDate: policyExpDate || null,
          deficiencies: (complianceEvaluation as any).deficiencies ?? [],
          requiredCoverages: {
            generalLiability: requireGL ? glLimit : "No",
            autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
            workersComp: requireWC ? "Statutory Limits" : "No",
            umbrella: requireUmbrella ? umbrellaLimit : "No",
            pollution: requirePollution ? "$2,000,000" : "No",
          },
          endorsements: {
            additionalInsured: true,
            waiverOfSubrogation: true,
            primaryNonContributory: true,
          },
        },
            recipients: [
          brokerEmail,
          subEmail.trim(),
          ...(workflowType === "upload_verify" && !isGreen ? [activeJob.gcEmail] : []),
        ].filter(Boolean),
      })

      if (workflowType === "request_coi") {
        showToast(
          "COI Request Dispatched",
          `Automated requirements package sent to ${subName.trim()} and insurance broker.`,
          "success"
        )
      } else if (isGreen) {
        showToast(
          "Subcontractor Verified (Green)",
          `${subName.trim()} verified! Field access and badges unlocked on deck.`,
          "success"
        )
      } else {
        showToast(
          "Deficiency Flagged",
          `${subName.trim()} has expired or deficient coverage. Jobsite access restricted.`,
          "warning"
        )
      }

      closeModule()
    } catch (err: any) {
      console.error("[SubcontractorCOIModule] Submit error:", err)
      showToast("Submission Error", err?.message || "Failed to submit COI record.", "error")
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
                {language === "es" ? "COI de Subcontratista" : "Subcontractor COI Module"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-indigo-700 border-indigo-500/30 bg-indigo-500/5 shrink-0 font-bold">
                5 Coverage Pillars
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              Configure minimum required coverage limits, dispatch requirement packages, or upload and AI-verify ACORD 25 credentials on site.
            </p>
          </div>
        </div>
      </div>

      {/* Step 1: Select Saved Sub OR Enter New Sub */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <History className="size-3.5 text-primary shrink-0" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              Select Saved Subcontractor
            </h3>
          </div>
          <span className="text-[10px] text-muted-foreground font-semibold">Pre-approved by Admin</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {savedSubs.map((sub, i) => {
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
                    {(() => {
                      const st = coiStatusOf(sub.name)
                      if (st === "verified") return <span className="text-[9.5px] font-bold text-emerald-600">● Verified, field badge unlocked</span>
                      if (st === "deficient") return <span className="text-[9.5px] font-bold text-rose-600">● Deficient, access restricted</span>
                      if (st === "pending_broker") return <span className="text-[9.5px] font-bold text-amber-600">● COI pending</span>
                      return null
                    })()}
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

      {/* Subcontractor Entity Inputs */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            1
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Subcontractor Entity & Contact Details
          </h3>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
              <Building className="size-3 text-muted-foreground" />
              <span>Business Legal Name:</span>
            </label>
            <Input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
              placeholder="e.g. Pacific Rebar Ironworks LLC"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                <User className="size-3 text-muted-foreground" />
                <span>Contact Person:</span>
              </label>
              <Input
                value={subContact}
                onChange={(e) => setSubContact(e.target.value)}
                className="text-xs h-10 rounded-2xl border-border/80"
                placeholder="e.g. Gary Simmons"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                <Wrench className="size-3 text-muted-foreground" />
                <span>Trade / Craft Scope:</span>
              </label>
              <Input
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="text-xs h-10 rounded-2xl border-border/80"
                placeholder="e.g. Rebar Reinforcement"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                <Mail className="size-3 text-muted-foreground" />
                <span>Dispatch / Broker Email:</span>
              </label>
              <Input
                type="email"
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                className="text-xs h-10 rounded-2xl border-border/80"
                placeholder="gary@pacificrebar.com"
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
                placeholder="(562) 555-3921"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Configure 5 Minimum Coverage Pillars */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              2
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              5 Minimum Coverage Pillars
            </h3>
          </div>
          <Badge className="bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/30 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
            Mandatory Schedule
          </Badge>
        </div>

        <div className="space-y-2">
          {/* General Liability */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">1. Commercial General Liability (GL)</p>
              <p className="text-[10.5px] text-muted-foreground">Each Occurrence / General Aggregate</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">{glLimit}</span>
              <Switch checked={requireGL} onCheckedChange={setRequireGL} />
            </div>
          </div>

          {/* Auto Liability */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">2. Commercial Auto Liability</p>
              <p className="text-[10.5px] text-muted-foreground">Combined Single Limit (Any Auto)</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">$1,000,000</span>
              <Switch checked={requireAuto} onCheckedChange={setRequireAuto} />
            </div>
          </div>

          {/* Workers' Comp */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">3. Workers' Compensation & EL</p>
              <p className="text-[10.5px] text-muted-foreground">Statutory Limits + $1,000,000 Employer's Liability</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">Statutory</span>
              <Switch checked={requireWC} onCheckedChange={setRequireWC} />
            </div>
          </div>

          {/* Umbrella */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">4. Commercial Umbrella / Excess Liability</p>
              <p className="text-[10.5px] text-muted-foreground">Over underlying GL, Auto & WC</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">{umbrellaLimit}</span>
              <Switch checked={requireUmbrella} onCheckedChange={setRequireUmbrella} />
            </div>
          </div>

          {/* Pollution */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">5. Pollution / Hazardous Trade Liability</p>
              <p className="text-[10.5px] text-muted-foreground">Environmental / excavation / saw-cutting</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">$2,000,000</span>
              <Switch checked={requirePollution} onCheckedChange={setRequirePollution} />
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Workflow Type Selection (The Decision Diamond) */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            3
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Select Workflow Action Type
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setWorkflowType("request_coi")}
            className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
              workflowType === "request_coi"
                ? "border-primary bg-primary/10 shadow-xs ring-2 ring-primary/25"
                : "border-border/80 bg-background hover:bg-muted/40"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <Send className="size-4 text-primary" />
              {workflowType === "request_coi" && (
                <span className="size-2 rounded-full bg-primary" />
              )}
            </div>
            <p className="text-xs font-bold text-foreground">Request COI</p>
            <p className="text-[10.5px] text-muted-foreground mt-0.5">
              Dispatch requirement package to Subcontractor & Broker
            </p>
          </button>

          <button
            type="button"
            onClick={() => setWorkflowType("upload_verify")}
            className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
              workflowType === "upload_verify"
                ? "border-indigo-600 bg-indigo-500/10 shadow-xs ring-2 ring-indigo-500/25"
                : "border-border/80 bg-background hover:bg-muted/40"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <Upload className="size-4 text-indigo-600" />
              {workflowType === "upload_verify" && (
                <span className="size-2 rounded-full bg-indigo-600" />
              )}
            </div>
            <p className="text-xs font-bold text-foreground">Upload & Verify</p>
            <p className="text-[10.5px] text-muted-foreground mt-0.5">
              Scan ACORD 25 photo with AI OCR limits & dates check
            </p>
          </button>
        </div>

        {/* Dynamic Branch Content: Upload & Verify */}
        {workflowType === "upload_verify" && (
          <div className="pt-2 space-y-3 border-t border-border/60">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*,application/pdf"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            {!scannedImage ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-6 rounded-2xl border-2 border-dashed border-indigo-500/40 bg-indigo-500/5 hover:bg-indigo-500/10 transition-colors cursor-pointer text-center space-y-2"
              >
                <div className="size-10 rounded-full bg-indigo-500/15 text-indigo-600 flex items-center justify-center mx-auto">
                  <Camera className="size-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Take Photo / Upload ACORD 25 Certificate</p>
                  <p className="text-[10.5px] text-muted-foreground mt-0.5">
                    Gemini AI will automatically parse Policy Numbers, Expiration Dates & Limits
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-video max-h-48 rounded-2xl border border-border overflow-hidden bg-black/5 flex items-center justify-center">
                  {/* <img src={scannedImage} alt="Scanned COI" className="w-full h-full object-contain" /> */}
                  {scannedImage.startsWith("data:application/pdf") ? (
  <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
    <FileCheck className="size-8" />
    PDF uploaded
  </div>
) : (
  <img src={scannedImage} alt="Scanned COI" className="w-full h-full object-contain" />
)}
                  <Button
                    size="xs"
                    variant="secondary"
                    className="absolute top-2 right-2 text-[10px] h-7 bg-background/90"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <RefreshCw className="size-3 mr-1" /> Re-scan
                  </Button>
                </div>

                {isScanning && (
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center gap-2 text-xs font-medium text-indigo-700 animate-pulse">
                    <Sparkles className="size-4 text-indigo-600" />
                    AI analyzing policy endorsements & expiration date...
                  </div>
                )}

                {/* Parsed Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl border bg-muted/30">
                    <span className="text-[10px] text-muted-foreground block">Insurer / Carrier:</span>
                    <span className="font-semibold text-foreground">{carrierName || "Pending AI scan"}</span>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-muted/30">
                    <span className="text-[10px] text-muted-foreground block">Policy Expiration Date:</span>
                    <Input
                      type="date"
                      value={policyExpDate}
                      onChange={(e) => setPolicyExpDate(e.target.value)}
                      className="h-8 text-xs font-mono font-semibold"
                    />
                  </div>
                </div>

                {/* Evaluation Banner (Green vs Amber/Red) */}
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                    complianceEvaluation.isGreen
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                      : complianceEvaluation.isRed
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {complianceEvaluation.isGreen ? (
                      <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                    ) : complianceEvaluation.isRed ? (
                      <AlertTriangle className="size-4 text-rose-600 shrink-0" />
                    ) : (
                      <Clock className="size-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-xs font-bold">{complianceEvaluation.label}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[9.5px] font-bold ${
                      complianceEvaluation.isGreen
                        ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/20"
                        : complianceEvaluation.isRed
                        ? "border-rose-500/40 text-rose-700 bg-rose-500/20"
                        : "border-amber-500/40 text-amber-700 bg-amber-500/20"
                    }`}
                  >
                    {complianceEvaluation.isGreen ? "Green Signal" : complianceEvaluation.isRed ? "Restricted" : "Review"}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Submit / Action Button */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || !subName}
          className={`w-full h-12 text-xs font-black text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer ${
            workflowType === "upload_verify" && complianceEvaluation.isGreen
              ? "bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800"
              : workflowType === "upload_verify" && complianceEvaluation.isRed
              ? "bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800"
              : "bg-gradient-to-r from-indigo-600 to-primary hover:from-indigo-700 hover:to-primary/90"
          }`}
        >
          {workflowType === "request_coi" ? (
            <>
              <Send className="size-4" />
              <span>{isSubmitting ? "Dispatching..." : "Dispatch Automated Requirement Package"}</span>
            </>
          ) : workflowType === "upload_verify" && !hasScanned ? (
            <>
              <Upload className="size-4" />
              <span>Upload certificate first</span>
            </>
          ) : complianceEvaluation.isGreen ? (
            <>
              <CheckCircle2 className="size-4" />
              <span>{isSubmitting ? "Syncing..." : "Mark Subcontractor Verified (Green) & Unlock Badges"}</span>
            </>
          ) : (
            <>
              <AlertTriangle className="size-4" />
              <span>{isSubmitting ? "Logging..." : "Flag Deficient (Restrict Jobsite Access)"}</span>
            </>
          )}
        </Button>

        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <Zap className="size-3.5 text-indigo-600" />
            Syncs to Supabase & Admin Compliance Log in Real-Time
          </span>
          <span className="text-[10px] font-mono font-bold text-foreground">LIVE AUDIT</span>
        </div>
      </div>
    </div>
  )
}
