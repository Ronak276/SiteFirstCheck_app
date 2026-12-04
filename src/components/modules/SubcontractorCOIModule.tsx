import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_SAVED_SUBCONTRACTORS } from "@/data/mockData"
import { submissionsService } from "@/services/submissionsService"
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
  CheckCircle2,
  FileCheck,
  Zap,
} from "lucide-react"

export function SubcontractorCOIModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    addSubmission,
    language,
    showToast,
  } = useApp()

  const [subName, setSubName] = React.useState("")
  const [subNameTouched, setSubNameTouched] = React.useState(false)
  const [subContact, setSubContact] = React.useState("")
  const [subContactTouched, setSubContactTouched] = React.useState(false)
  const [subEmail, setSubEmail] = React.useState("")
  const [subPhone, setSubPhone] = React.useState("")
  const [trade, setTrade] = React.useState("")

  // Coverages Required
  const [requireGL, setRequireGL] = React.useState(true)
  const [glLimit] = React.useState("$1,000,000 / $2,000,000")
  const [requireAuto, setRequireAuto] = React.useState(true)
  const [requireWC, setRequireWC] = React.useState(true)
  const [requireUmbrella, setRequireUmbrella] = React.useState(true)
  const [umbrellaLimit] = React.useState("$5,000,000")
  const [requirePollution, setRequirePollution] = React.useState(false)

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [subList, setSubList] = React.useState(MOCK_SAVED_SUBCONTRACTORS)

  React.useEffect(() => {
    async function loadLiveSubs() {
      try {
        const subs = await submissionsService.fetchAll()
        const subCoiRecords = (subs || []).filter((s) => s.moduleType === "subcontractor_coi")
        if (subCoiRecords.length > 0) {
          const liveItems = subCoiRecords.map((r) => ({
            name: r.data?.subcontractorName || r.title.replace("Subcontractor COI Collection: ", ""),
            trade: r.data?.trade || "Trade Subcontractor",
            contact: r.data?.contactPerson || "Lead Representative",
            email: r.data?.email || "",
            phone: r.data?.phone || "",
            defaultLimits: "$1M / $2M GL • $1M Auto • Statutory WC",
          }))
          // Deduplicate by name
          const combined = [...liveItems, ...MOCK_SAVED_SUBCONTRACTORS]
          const unique = combined.filter((v, i, a) => a.findIndex((t) => t.name.toLowerCase() === v.name.toLowerCase()) === i)
          setSubList(unique)
        }
      } catch (err) {
        console.warn("[SubcontractorCOIModule] Could not load live subs:", err)
      }
    }
    loadLiveSubs()
  }, [])

  const handleSelectSavedSub = (sub: { name: string; contact: string; email: string; phone: string; trade: string }) => {
    setSubName(sub.name)
    setSubNameTouched(false)
    setSubContact(sub.contact)
    setSubContactTouched(false)
    setSubEmail(sub.email)
    setSubPhone(sub.phone)
    setTrade(sub.trade)
  }

  const subNameValidation = validateLegalEntityName(subName, "Subcontractor Business Legal Name")
  const showSubNameError =
    Boolean(subNameValidation) && (subNameTouched || subName.trim().length > 0)
  const subContactValidation = validatePersonName(subContact, "Contact Person")
  const showSubContactError =
    Boolean(subContactValidation) && (subContactTouched || subContact.trim().length > 0)

  const handleSubmit = async () => {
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
      closeModule()
    } catch (err: any) {
      console.error("[SubcontractorCOIModule] Submit error:", err)
      showToast("Submission Error", err?.message || "Failed to submit COI request.", "error")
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
                {language === "es" ? "COI de Subcontratista" : "Request Subcontractor COI"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-indigo-700 border-indigo-500/30 bg-indigo-500/5 shrink-0 font-bold">
                Sub Compliance
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Recopile y verifique el cumplimiento del seguro de los subcontratistas antes de que inicien labores."
                : "Collect and verify subcontractor insurance policy limits before workers arrive on deck."}
            </p>
          </div>
        </div>
      </div>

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

      {/* 2. Required Insurance Limits & Coverages */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              2
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              Required Insurance Limits
            </h3>
          </div>
          <Badge className="bg-indigo-500/15 text-indigo-800 border-indigo-500/30 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
            Jobsite Compliance
          </Badge>
        </div>

        <div className="space-y-2">
          {/* General Liability */}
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

          {/* Auto Liability */}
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

          {/* Workers' Comp */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">Workers' Compensation & Employer's Liability</p>
              <p className="text-[10.5px] text-muted-foreground">Statutory Limits + $1,000,000 EL</p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] font-bold text-foreground">Statutory</span>
              <Switch checked={requireWC} onCheckedChange={setRequireWC} />
            </div>
          </div>

          {/* Umbrella */}
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-muted/30">
            <div className="min-w-0 pr-2">
              <p className="font-bold text-foreground text-xs leading-snug">Commercial Umbrella / Excess Liability</p>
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

      {/* Submit Button */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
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

        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <Zap className="size-3.5 text-indigo-600" />
            Automatic COI Compliance Tracking on Deck
          </span>
          <span className="text-[10px] font-mono font-bold text-foreground">GEOFENCE ACTIVE</span>
        </div>
      </div>
    </div>
  )
}
