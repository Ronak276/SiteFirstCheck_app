import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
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
  Save,
  CheckCircle2,
  Clock,
  Sparkles,
  Mic,
  ShieldCheck,
} from "lucide-react"

export function CustomerCOIModule() {
  const {
    closeModule,
    activeJob,
    companyName,
    foremanName,
    brokerEmail,
    openVoiceModal,
    addSubmission,
    language,
    t,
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
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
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

      {/* Form Fields */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              1. Certificate Holder (General Contractor / Owner)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Certificate Holder / Additional Insured Legal Name:
              </label>
              <Input
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="text-xs"
                placeholder="e.g. Turner Construction Company Inc."
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Holder Mailing Address:
              </label>
              <Input
                value={holderAddress}
                onChange={(e) => setHolderAddress(e.target.value)}
                className="text-xs"
                placeholder="Street address, City, State, ZIP"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              2. Project Details (Auto-filled from Today's Job)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Project / Job Name:
              </label>
              <Input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Jobsite Location:
              </label>
              <Input
                value={projectAddress}
                onChange={(e) => setProjectAddress(e.target.value)}
                className="text-xs"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              3. Delivery & Endorsements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  GC / Customer Delivery Email:
                </label>
                <Input
                  type="email"
                  value={deliveryEmail}
                  onChange={(e) => setDeliveryEmail(e.target.value)}
                  className="text-xs"
                  placeholder="gc-safety@turner.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Send Copy To (CC):
                </label>
                <Input
                  type="email"
                  value={ccEmail}
                  onChange={(e) => setCcEmail(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Special Wording */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Special Endorsements / Description of Operations:
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleVoiceSpecialWording}
                  className="h-5 text-[10px] text-primary gap-1"
                >
                  <Mic className="size-2.5" />
                  Voice Dictate
                </Button>
              </div>
              <Textarea
                value={specialWording}
                onChange={(e) => setSpecialWording(e.target.value)}
                className="text-xs"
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
                  className={`p-2 rounded-xl border text-xs font-semibold text-center transition-all ${
                    urgency === "normal"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  Standard (24h)
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency("rush")}
                  className={`p-2 rounded-xl border text-xs font-semibold text-center transition-all ${
                    urgency === "rush"
                      ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold ring-2 ring-amber-500/20"
                      : "border-border text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  ⚡ Rush (2 Hours)
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency("urgent")}
                  className={`p-2 rounded-xl border text-xs font-semibold text-center transition-all ${
                    urgency === "urgent"
                      ? "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold ring-2 ring-rose-500/20"
                      : "border-border text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  🚨 Immediate Gate Hold
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit button */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmitCOI}
            disabled={isSubmitting || !holderName || !deliveryEmail}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Submit Certificate Request to Broker Team
          </Button>
        </div>
      </div>
  )
}
