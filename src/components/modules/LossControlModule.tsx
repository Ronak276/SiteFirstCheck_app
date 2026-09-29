import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import {
  ArrowLeft,
  Send,
  Shield,
} from "lucide-react"

export function LossControlModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    addSubmission,
    language,
  } = useApp()

  const [requestedDate, setRequestedDate] = React.useState(
    new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0]
  )
  const [preferredTime, setPreferredTime] = React.useState("09:00 AM")
  const [focusArea, setFocusArea] = React.useState("Shoring & High-Rise Edge Fall Protection Audit")
  const [jobScope, setJobScope] = React.useState(
    "Active level 4 concrete slab placement, rebar tying, and post-tension cable install."
  )
  const [attendeeName, setAttendeeName] = React.useState(activeJob.superintendent)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "loss_control",
      title: `Loss Control Visit Request: ${activeJob.name}`,
      data: {
        projectName: activeJob.name,
        address: `${activeJob.address}, ${activeJob.cityStateZip}`,
        superintendent: attendeeName,
        requestedDate,
        preferredTime,
        focusArea,
        jobScope,
      },
      recipients: ["losscontrol@reliableriskmgmt.com", brokerEmail],
    })
    setIsSubmitting(false)
    closeModule()
  }

  return (
    <div className="flex flex-col min-h-full bg-background animate-in fade-in duration-200">
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          {language === "es" ? "Volver" : "Back"}
        </button>

        <div className="text-center">
          <h2 className="text-sm font-bold text-foreground">
            {language === "es" ? "Agendar Visita de Control de Pérdidas" : "Schedule Loss Control Visit"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Jobsite Safety Audit & Risk Engineering
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 7/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <Shield className="size-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">
                  Complimentary Risk Engineering Audit
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Have a certified safety inspector walk your active site to verify OSHA compliance.
                </p>
              </div>
            </div>
            <InvisibleAIPill label="Site Context Reused" confidence="100%" />
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Audit Date, Time & Site Scope
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Preferred Visit Date:
                </label>
                <Input
                  type="date"
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Preferred Time Window:
                </label>
                <Input
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Audit Focus / Specific Concern:
              </label>
              <Input
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="text-xs"
                placeholder="e.g. Scaffolding, Trenching, Crane Rigging"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Current Jobsite Activity / Scope:
              </label>
              <Textarea
                value={jobScope}
                onChange={(e) => setJobScope(e.target.value)}
                className="text-xs"
                rows={3}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Site Contact to Accompany Inspector:
              </label>
              <Input
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                className="text-xs"
              />
            </div>
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Route Loss Control Audit Request
          </Button>
        </div>
      </div>
    </div>
  )
}
