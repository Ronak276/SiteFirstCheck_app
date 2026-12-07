import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  FileSpreadsheet,
  Zap,
  Building,
  Mail,
  Send,
  CheckSquare,
  Square,
  Users,
  PlusCircle,
  AlertTriangle,
  Shield,
  PhoneCall,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Lock,
  FileCheck,
} from "lucide-react"

export function RequestsView() {
  const {
    activeJob,
    openModule,
    addSubmission,
    brokerEmail,
    language,
    t,
  } = useApp()

  const [gcName, setGcName] = React.useState("Turner / Hensel Phelps JV")
  const [holderAddress, setHolderAddress] = React.useState("100 Wilshire Blvd, Suite 1400, Los Angeles, CA 90017")
  const [ccEmail, setCcEmail] = React.useState("management@titanconcrete-ca.com, safety@titanconcrete-ca.com")
  const [projectName, setProjectName] = React.useState("Skyline Tower Phase 2 - Job #8841")
  const [recipientEmail, setRecipientEmail] = React.useState("compliance@turner-construction.com")
  const [isAdditionalInsured, setIsAdditionalInsured] = React.useState(true)
  const [isWaiverSubrogation, setIsWaiverSubrogation] = React.useState(true)
  const [isPrimaryNonContrib, setIsPrimaryNonContrib] = React.useState(false)
  const [isCrewWaiting, setIsCrewWaiting] = React.useState(true)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSendCOIRequest = async () => {
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "customer_coi",
        title: `URGENT COI REQUEST: ${gcName} - ${projectName}`,
        data: {
          holderName: gcName,
          projectName,
          recipientEmail,
          endorsements: {
            additionalInsured: isAdditionalInsured,
            waiverSubrogation: isWaiverSubrogation,
            primaryNonContributory: isPrimaryNonContrib,
          },
          crewWaitingStoppage: isCrewWaiting,
          urgency: isCrewWaiting ? "CRITICAL_JOB_STOPPAGE" : "STANDARD_RUSH",
        },
        recipients: [recipientEmail, brokerEmail],
      },
      false
    )
    setIsSubmitting(false)
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Broker Dispatch Desk Online Status Banner - Clean Light Style */}
      <div className="flex items-center justify-between p-3.5 rounded-3xl bg-card border border-border/80 text-foreground shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
            <Zap className="size-4.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold leading-tight">BROKER DISPATCH DESK</h4>
            <p className="text-[10.5px] text-muted-foreground">
              {language === "es" ? "Las solicitudes prioritarias se revisan por el equipo." : "Priority requests are reviewed by the team."}
            </p>
          </div>
        </div>
        <Badge className="bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-0.5">
          ONLINE
        </Badge>
      </div>

      {/* Gate Access Priority Card - Clean Light Style */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-xs border border-amber-500/30 space-y-2.5">
        <div className="flex items-center justify-between">
          <Badge className="bg-amber-600 text-white font-bold text-[10px] px-2.5 py-0.5 shadow-2xs">
            ! GATE ACCESS PRIORITY
          </Badge>
          <span className="text-[10.5px] font-mono text-muted-foreground font-bold">POLICY #GL-882-001</span>
        </div>

        <h3 className="text-base font-black tracking-tight leading-snug text-foreground">
          Need Insurance Certificate (COI) Right Now?
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed font-medium">
          {language === "es"
            ? "Esta es una solicitud para revisión. El equipo dará seguimiento sobre la emisión y entrega del certificado."
            : "This is a request for review. The team will follow up about certificate issuance and delivery."}
        </p>
      </div>

      {/* Fast-Track COI Generator Form */}
      <div className="rounded-3xl border border-primary/20 bg-card p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-4.5 text-primary" />
            <h4 className="text-xs font-bold text-foreground">Fast-Track COI Generator</h4>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => openModule("customer_coi")}
              className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
            >
              <span>Full Screen</span>
              <ChevronRight className="size-3" />
            </Button>
            <Badge variant="outline" className="text-[10px] font-bold px-2">
              Step 1 of 1
            </Badge>
          </div>
        </div>

        {/* Input 1: GC / Cert Holder Name */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            General Contractor / Certificate Holder Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Building className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              value={gcName}
              onChange={(e) => setGcName(e.target.value)}
              placeholder="e.g. Turner / Hensel Phelps JV"
              className="pl-9.5 h-10 text-xs font-medium rounded-xl"
            />
          </div>
        </div>

        {/* Input 2: Project Name & Number */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            Project Name & Number <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Building className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Skyline Tower Phase 2 - Job #8841"
              className="pl-9.5 h-10 text-xs font-medium rounded-xl"
            />
          </div>
        </div>

        {/* Input 3: Recipient Email */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            Recipient Email for Instant Dispatch <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
            <Input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="e.g. compliance@turner-construction.com"
              className="pl-9.5 h-10 text-xs font-medium rounded-xl"
            />
          </div>
        </div>

        {/* Endorsements Checklist */}
        <div className="space-y-2.5 pt-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Required Contract Endorsements
          </label>

          <div
            onClick={() => setIsAdditionalInsured(!isAdditionalInsured)}
            className="flex items-start gap-3 p-3 rounded-2xl border border-border/80 bg-muted/20 cursor-pointer transition-all hover:bg-muted/40 active:scale-99"
          >
            {isAdditionalInsured ? (
              <CheckSquare className="size-4.5 text-primary shrink-0 mt-0.5" />
            ) : (
              <Square className="size-4.5 text-muted-foreground shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-bold text-foreground">Additional Insured Required</p>
              <p className="text-[10.5px] text-muted-foreground">Includes ongoing & completed operations</p>
            </div>
          </div>

          <div
            onClick={() => setIsWaiverSubrogation(!isWaiverSubrogation)}
            className="flex items-start gap-3 p-3 rounded-2xl border border-border/80 bg-muted/20 cursor-pointer transition-all hover:bg-muted/40 active:scale-99"
          >
            {isWaiverSubrogation ? (
              <CheckSquare className="size-4.5 text-primary shrink-0 mt-0.5" />
            ) : (
              <Square className="size-4.5 text-muted-foreground shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-bold text-foreground">Waiver of Subrogation</p>
              <p className="text-[10.5px] text-muted-foreground">Workers comp & general liability</p>
            </div>
          </div>

          <div
            onClick={() => setIsPrimaryNonContrib(!isPrimaryNonContrib)}
            className="flex items-start gap-3 p-3 rounded-2xl border border-border/80 bg-muted/20 cursor-pointer transition-all hover:bg-muted/40 active:scale-99"
          >
            {isPrimaryNonContrib ? (
              <CheckSquare className="size-4.5 text-primary shrink-0 mt-0.5" />
            ) : (
              <Square className="size-4.5 text-muted-foreground shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-bold text-foreground">Primary & Non-Contributory</p>
              <p className="text-[10.5px] text-muted-foreground">Endorsement ISO CG 20 01 standard</p>
            </div>
          </div>
        </div>

        {/* Crew Waiting Toggle Banner */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
          <div className="flex items-start gap-2.5 min-w-0 pr-2">
            <Zap className="size-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-foreground leading-snug">Crew waiting on site to pour</p>
              <p className="text-[10.5px] text-muted-foreground">Flags dispatch as critical job stoppage</p>
            </div>
          </div>
          <Switch
            checked={isCrewWaiting}
            onCheckedChange={setIsCrewWaiting}
          />
        </div>

        {/* Submit Button */}
        <Button
          type="button"
          onClick={handleSendCOIRequest}
          disabled={isSubmitting || !gcName || !recipientEmail}
          className="w-full min-h-12 py-3 px-3 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md gap-2 rounded-2xl active:scale-98 transition-transform whitespace-normal text-center leading-snug flex items-center justify-center"
        >
          <Send className="size-4 shrink-0" />
          <span>SEND URGENT COI REQUEST TO INSURANCE DESK</span>
        </Button>

        <p className="text-center text-[10.5px] text-muted-foreground flex items-center justify-center gap-1.5 font-medium">
          <CheckCircle2 className="size-3.5 text-emerald-600" />
          {language === "es"
            ? "La emisión y entrega del certificado están sujetas a revisión."
            : "Certificate issuance and delivery are subject to review."}
        </p>
      </div>

      {/* Field Services Hub List */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            Field Services Hub
          </h3>
          <span className="text-[10.5px] font-mono text-muted-foreground font-semibold">POLICY #GL-882-001</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Direct operational connectors to risk mitigation, fleet additions, and audits.
        </p>

        <div className="space-y-2.5">
          {/* Customer COI Generator */}
          <div
            onClick={() => openModule("customer_coi")}
            className="group flex items-center justify-between p-4 rounded-3xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-xs active:scale-99"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
                <FileCheck className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-foreground truncate">Customer Outgoing COI</h4>
                  <Badge variant="outline" className="text-[9.5px] h-4.5 px-1.5 text-amber-700 border-amber-500/30 shrink-0 font-bold bg-amber-500/5">
                    {language === "es" ? "SOLO SOLICITUD" : "REQUEST ONLY"}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 leading-normal">
                  {language === "es"
                    ? "Esta es una solicitud. Nuestro equipo la revisará y dará seguimiento sobre la emisión y entrega del certificado."
                    : "This is a request. Our team will review it and follow up about certificate issuance and delivery."}
                </p>
                <p className="text-xs font-bold text-amber-600 mt-1">Full Template Editor</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 ml-1.5" />
          </div>

          {/* Subcontractor COI */}
          <div
            onClick={() => openModule("subcontractor_coi")}
            className="group flex items-center justify-between p-4 rounded-3xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-xs active:scale-99"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
                <Users className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-foreground truncate">Subcontractor Incoming COI</h4>
                  <Badge variant="outline" className="text-[9.5px] h-4.5 px-1.5 text-indigo-700 border-indigo-500/30 shrink-0 font-bold bg-indigo-500/5">
                    VERIFICATION
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 leading-normal">
                  Audit lower-tier subs, verify policy minimums, and review active endorsement statuses.
                </p>
                <p className="text-xs font-bold text-primary mt-1">14 Active Subs</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 ml-1.5" />
          </div>

          {/* Add New Equipment */}
          <div
            onClick={() => openModule("add_equipment")}
            className="group flex items-center justify-between p-4 rounded-3xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-xs active:scale-99"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
                <PlusCircle className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-foreground truncate">Add New Equipment</h4>
                  <Badge variant="outline" className="text-[9.5px] h-4.5 px-1.5 text-amber-700 border-amber-500/30 shrink-0 font-bold bg-amber-500/5">
                    INSTANT ADD
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 leading-normal">
                  Snap VIN, serial plate, or rental agreement on the ground to attach heavy machinery.
                </p>
                <p className="text-xs font-bold text-emerald-700 mt-1">OCR Camera Ready</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 ml-1.5" />
          </div>

          {/* Notify Broker of a Possible Claim */}
          <div
            onClick={() => openModule("claim_alert")}
            className="group flex items-center justify-between p-4 rounded-3xl border border-rose-500/30 bg-rose-500/5 hover:border-rose-500 transition-all cursor-pointer shadow-xs active:scale-99"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-2xs">
                <AlertTriangle className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs font-bold text-rose-700">Notify Broker of a Possible Claim</h4>
                  <Badge className="bg-rose-500/20 text-rose-800 border border-rose-500/30 text-[9.5px] h-4.5 px-1.5 shrink-0 font-bold">
                    PRIORITY RED
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 leading-normal">
                  Immediate GL, property, or job site incident escalation triggering rapid adjuster response.
                </p>
                <p className="text-xs font-bold text-rose-600 mt-1">24/7 Hotline Sync</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-rose-600 shrink-0 ml-1.5" />
          </div>

          {/* Loss Control Visit Request */}
          <div
            onClick={() => openModule("loss_control")}
            className="group flex items-center justify-between p-4 rounded-3xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-xs active:scale-99"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700">
                <Shield className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-foreground truncate">Loss Control Visit Request</h4>
                  <Badge variant="outline" className="text-[9.5px] h-4.5 px-1.5 text-teal-700 border-teal-500/30 shrink-0 font-bold bg-teal-500/5">
                    COMPLIANCE
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1 leading-normal">
                  Book an authorized risk engineer to walk high-angle crane picks or concrete pours.
                </p>
                <p className="text-xs font-bold text-foreground mt-1">Next Avail: Tomorrow</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 ml-1.5" />
          </div>
        </div>
      </div>

      {/* Desk Hotline Footer */}
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/50 border border-border/80 text-xs">
        <span className="flex items-center gap-2 text-muted-foreground font-semibold">
          <PhoneCall className="size-4 text-primary" />
          Desk Hotline: <span className="font-bold text-foreground">1-800-555-RISK</span>
        </span>
        <span className="font-mono text-muted-foreground font-bold">Ext. #402</span>
      </div>
    </div>
  )
}
