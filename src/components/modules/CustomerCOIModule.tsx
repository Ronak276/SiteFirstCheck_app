import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  FileCheck,
  Building,
  Mail,
  Send,
  Sparkles,
  Mic,
  ShieldCheck,
  MapPin,
  Clock,
  Zap,
  CheckCircle2,
} from "lucide-react"

export function CustomerCOIModule() {
  const {
    closeModule,
    activeJob,
    companyName,
    brokerEmail,
    openVoiceModal,
    addSubmission,
    language,
  } = useApp()

  const [holderName, setHolderName] = React.useState(activeJob.gcCompany)
  const [holderAddress, setHolderAddress] = React.useState("100 Wilshire Blvd, Suite 1400, Los Angeles, CA 90017")
  const [projectName, setProjectName] = React.useState(activeJob.name)
  const [projectAddress, setProjectAddress] = React.useState(`${activeJob.address}, ${activeJob.cityStateZip}`)
  const [deliveryEmail, setDeliveryEmail] = React.useState(activeJob.gcEmail)
  const [ccEmail, setCcEmail] = React.useState("management@titanconcrete-ca.com")
  const [specialWording, setSpecialWording] = React.useState(
    "Include Primary & Non-Contributory wording and Waiver of Subrogation in favor of General Contractor."
  )
  const [urgency, setUrgency] = React.useState<"normal" | "rush" | "urgent">("rush")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleVoiceSpecialWording = () => {
    openVoiceModal("Special Insurance Endorsement Wording", (transcript) => {
      setSpecialWording(transcript)
    })
  }

  const handleSubmitCOI = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "customer_coi",
      title: `COI Request: Certificate for ${holderName} (${activeJob.name})`,
      data: {
        certificateHolder: holderName,
        holderAddress,
        projectName,
        projectAddress,
        deliveryEmail,
        ccEmail,
        specialWording,
        urgency,
        contractor: companyName,
      },
      recipients: [brokerEmail, deliveryEmail, ccEmail],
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          Module 3/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <FileCheck className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Solicitar COI para Cliente / GC" : "Request COI for Customer / GC"}
              </h2>
              <InvisibleAIPill label="100% Match" confidence="100%" />
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "¿Necesita comprobante de seguro para comenzar a trabajar hoy? Lo transmitiremos directamente al equipo de emisión."
                : "Need proof of insurance for the General Contractor today? We'll transmit this directly to the Reliable Risk issuance team."}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Certificate Holder Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            1
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Certificate Holder (General Contractor / Owner)
          </h3>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
              <Building className="size-3 text-muted-foreground" />
              <span>Holder / Additional Insured Legal Name:</span>
            </label>
            <Input
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
              placeholder="e.g. Turner Construction Company Inc."
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
              <MapPin className="size-3 text-muted-foreground" />
              <span>Holder Mailing Address:</span>
            </label>
            <Input
              value={holderAddress}
              onChange={(e) => setHolderAddress(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
              placeholder="Street address, City, State, ZIP"
            />
          </div>
        </div>
      </div>

      {/* 2. Project Details Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
              2
            </span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground truncate">
              Project Details
            </h3>
          </div>
          <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
            <CheckCircle2 className="size-2.5 mr-1 text-emerald-600" />
            Auto-Filled
          </Badge>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Project / Job Name:
            </label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Jobsite Location:
            </label>
            <Input
              value={projectAddress}
              onChange={(e) => setProjectAddress(e.target.value)}
              className="text-xs h-10 rounded-2xl border-border/80"
            />
          </div>
        </div>
      </div>

      {/* 3. Delivery & Endorsements Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-5.5 items-center justify-center rounded-full bg-primary text-[10.5px] font-bold text-white shadow-2xs">
            3
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Delivery & Endorsements
          </h3>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                <Mail className="size-3 text-muted-foreground" />
                <span>GC Delivery Email:</span>
              </label>
              <Input
                type="email"
                value={deliveryEmail}
                onChange={(e) => setDeliveryEmail(e.target.value)}
                className="text-xs h-10 rounded-2xl border-border/80"
                placeholder="gc-safety@turner.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5 flex items-center gap-1">
                <Mail className="size-3 text-muted-foreground" />
                <span>Send Copy To (CC):</span>
              </label>
              <Input
                type="email"
                value={ccEmail}
                onChange={(e) => setCcEmail(e.target.value)}
                className="text-xs h-10 rounded-2xl border-border/80"
              />
            </div>
          </div>

          {/* Special Wording */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Special Endorsements / Description:
              </label>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleVoiceSpecialWording}
                className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2"
              >
                <Mic className="size-3" />
                <span>Voice Dictate</span>
              </Button>
            </div>
            <Textarea
              value={specialWording}
              onChange={(e) => setSpecialWording(e.target.value)}
              className="text-xs font-medium rounded-2xl border-border/80 min-h-[72px] resize-none leading-relaxed"
              rows={3}
            />
          </div>

          {/* Urgency Selector */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              Required Issuance Speed:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setUrgency("normal")}
                className={`h-9.5 rounded-xl border text-xs font-bold flex items-center justify-center transition-all cursor-pointer shadow-2xs ${
                  urgency === "normal"
                    ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/25"
                    : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                Standard (24h)
              </button>
              <button
                type="button"
                onClick={() => setUrgency("rush")}
                className={`h-9.5 rounded-xl border text-xs font-bold flex items-center justify-center transition-all cursor-pointer shadow-2xs ${
                  urgency === "rush"
                    ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300 ring-2 ring-amber-500/25"
                    : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                ⚡ Rush (2h)
              </button>
              <button
                type="button"
                onClick={() => setUrgency("urgent")}
                className={`h-9.5 rounded-xl border text-xs font-bold flex items-center justify-center transition-all cursor-pointer shadow-2xs ${
                  urgency === "urgent"
                    ? "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-300 ring-2 ring-rose-500/25"
                    : "border-border/80 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                🚨 Gate Hold
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="space-y-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSubmitCOI}
          disabled={isSubmitting || !holderName || !deliveryEmail}
          className="w-full h-12 text-xs font-black bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer"
        >
          <Send className="size-4" />
          <span>{isSubmitting ? "Submitting Request..." : "Submit Certificate Request to Broker Team"}</span>
        </Button>

        <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <Zap className="size-3.5 text-amber-600" />
            Fast-Track Broker SLA: &lt; 8 min dispatch
          </span>
          <span className="text-[10px] font-mono font-bold text-foreground">SLA GUARANTEED</span>
        </div>
      </div>
    </div>
  )
}
