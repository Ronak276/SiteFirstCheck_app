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
          Module 7/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <Shield className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Agendar Visita de Control de Pérdidas" : "Schedule Loss Control Visit"}
              </h2>
              <InvisibleAIPill label="100% Match" confidence="100%" />
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Solicite una auditoría técnica en obra para reducir riesgos y prevenir aumentos de prima."
                : "Have a certified safety risk engineer walk your active site to verify OSHA compliance and reduce claims."}
            </p>
          </div>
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
  )
}
