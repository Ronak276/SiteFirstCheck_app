import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_SAVED_SUBCONTRACTORS } from "@/data/mockData"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  ArrowLeft,
  Send,
  History,
  Shield,
} from "lucide-react"

export function SubcontractorCOIModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    addSubmission,
    language,
  } = useApp()

  const [subName, setSubName] = React.useState("")
  const [subContact, setSubContact] = React.useState("")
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

  const handleSelectSavedSub = (sub: typeof MOCK_SAVED_SUBCONTRACTORS[0]) => {
    setSubName(sub.name)
    setSubContact(sub.contact)
    setSubEmail(sub.email)
    setSubPhone(sub.phone)
    setTrade(sub.trade)
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "subcontractor_coi",
      title: `Subcontractor COI Collection: ${subName}`,
      data: {
        subcontractorName: subName,
        contactPerson: subContact,
        email: subEmail,
        phone: subPhone,
        trade,
        projectName: activeJob.name,
        requiredCoverages: {
          generalLiability: requireGL ? glLimit : "No",
          autoLiability: requireAuto ? "$1,000,000 CSL" : "No",
          workersComp: requireWC ? "Statutory Limits" : "No",
          umbrella: requireUmbrella ? umbrellaLimit : "No",
          pollution: requirePollution ? "$2,000,000" : "No",
        },
      },
      recipients: [brokerEmail, subEmail],
    })
    setIsSubmitting(false)
    closeModule()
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

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          Module 4/14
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
                {language === "es" ? "COI de Subcontratista" : "Request Subcontractor COI"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-indigo-700 border-indigo-500/30 bg-indigo-500/5 shrink-0">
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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <History className="size-3.5 text-primary" />
              Quick Pick: Saved Subcontractors
            </span>
            <span className="text-[10px] text-muted-foreground">Tap to auto-fill</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MOCK_SAVED_SUBCONTRACTORS.map((sub, i) => (
              <div
                key={i}
                onClick={() => handleSelectSavedSub(sub)}
                className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                  subName === sub.name
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border/70 bg-card hover:bg-muted/40"
                }`}
              >
                <p className="font-bold text-foreground truncate">{sub.name}</p>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
                  <span>{sub.trade}</span>
                  <span className="text-primary font-medium">{sub.contact}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Subcontractor Entity & Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Subcontractor Business Legal Name:
              </label>
              <Input
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                className="text-xs"
                placeholder="e.g. Sierra Environmental & Saw Cutting LLC"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Contact Person:
                </label>
                <Input
                  value={subContact}
                  onChange={(e) => setSubContact(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Ken Tanaka"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Trade / Scope of Work:
                </label>
                <Input
                  value={trade}
                  onChange={(e) => setTrade(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Core Drilling / Scaffolding"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Subcontractor Email:
                </label>
                <Input
                  type="email"
                  value={subEmail}
                  onChange={(e) => setSubEmail(e.target.value)}
                  className="text-xs"
                  placeholder="ken@sierracutting.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Phone Number:
                </label>
                <Input
                  value={subPhone}
                  onChange={(e) => setSubPhone(e.target.value)}
                  className="text-xs"
                  placeholder="(909) 555-4478"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Required Insurance Limits & Coverages
            </CardTitle>
            <CardDescription>
              Check off the policies the subcontractor must provide prior to site entry:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
              <div>
                <p className="font-bold text-foreground">Commercial General Liability (GL)</p>
                <p className="text-[11px] text-muted-foreground">Each Occurrence / General Aggregate</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-foreground">{glLimit}</span>
                <Switch checked={requireGL} onCheckedChange={setRequireGL} />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
              <div>
                <p className="font-bold text-foreground">Commercial Auto Liability</p>
                <p className="text-[11px] text-muted-foreground">Combined Single Limit (Any Auto)</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-foreground">$1,000,000</span>
                <Switch checked={requireAuto} onCheckedChange={setRequireAuto} />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
              <div>
                <p className="font-bold text-foreground">Workers' Compensation & Employer's Liability</p>
                <p className="text-[11px] text-muted-foreground">Statutory Limits + $1,000,000 EL</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-foreground">Statutory</span>
                <Switch checked={requireWC} onCheckedChange={setRequireWC} />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
              <div>
                <p className="font-bold text-foreground">Commercial Umbrella / Excess Liability</p>
                <p className="text-[11px] text-muted-foreground">Over underlying GL, Auto & WC</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-foreground">{umbrellaLimit}</span>
                <Switch checked={requireUmbrella} onCheckedChange={setRequireUmbrella} />
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 bg-muted/20">
              <div>
                <p className="font-bold text-foreground">Contractor's Pollution Liability (CPL)</p>
                <p className="text-[11px] text-muted-foreground">Environmental / abatement work</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-foreground">$2,000,000</span>
                <Switch checked={requirePollution} onCheckedChange={setRequirePollution} />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !subName}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Alert Back-Office & Request Sub Insurance
          </Button>
        </div>
      </div>
  )
}
