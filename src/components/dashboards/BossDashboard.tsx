import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Building2,
  FileText,
  CheckCircle2,
  Download,
} from "lucide-react"

export function BossDashboard() {
  const navigate = useNavigate()
  const {
    companyName,
    submissions,
    jobsites,
  } = useApp()

  const [filterType, setFilterType] = React.useState<"all" | "checklist" | "toolbox" | "claims">("all")

  const filteredSubmissions = submissions.filter((sub) => {
    if (filterType === "checklist") return sub.moduleType === "daily_checklist"
    if (filterType === "toolbox") return sub.moduleType === "toolbox_talk"
    if (filterType === "claims") return sub.moduleType === "claim_alert"
    return true
  })

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Boss Portal Header Card - Clean Light Mode */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Badge className="bg-primary/15 text-primary border border-primary/30 text-[10px] font-bold px-2.5 py-0.5">
            MANAGEMENT COMPLIANCE CONSOLE
          </Badge>
          <span className="text-[10.5px] text-muted-foreground font-mono font-semibold">Real-time Feed</span>
        </div>
        <div>
          <h2 className="text-base font-black tracking-tight text-foreground leading-snug">{companyName}</h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium leading-relaxed">
            Field Safety Logs, Foreman Signed PDFs & Compliance Audits
          </p>
        </div>

        {/* High-Level Metrics */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border/60 text-center">
          <div className="p-2 rounded-2xl bg-card/90 border border-border/60 shadow-2xs">
            <span className="text-lg font-black text-emerald-700">98.5%</span>
            <p className="text-[10px] text-muted-foreground font-bold">Safety Score</p>
          </div>
          <div className="p-2 rounded-2xl bg-card/90 border border-border/60 shadow-2xs">
            <span className="text-lg font-black text-foreground">{jobsites.length}</span>
            <p className="text-[10px] text-muted-foreground font-bold">Active Jobsites</p>
          </div>
          <div className="p-2 rounded-2xl bg-card/90 border border-border/60 shadow-2xs">
            <span className="text-lg font-black text-amber-700">2</span>
            <p className="text-[10px] text-muted-foreground font-bold">Cert Expirations</p>
          </div>
        </div>
      </div>

      {/* Field Support Desk Card */}
      <div
        onClick={() => navigate("/support")}
        className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-card p-4 shadow-2xs hover:border-primary/50 transition-all cursor-pointer active:scale-98 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-2xl bg-primary text-white flex items-center justify-center font-black shadow-xs shrink-0">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-foreground">Field Support Desk</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
              Review live tickets from site foremen & escalate to Super Admin
            </p>
          </div>
        </div>
        <Button variant="outline" size="xs" className="h-8 text-[11px] font-bold gap-1 shrink-0">
          <span>Open Desk</span>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-stretch gap-1 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            filterType === "all"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>All Feeds ({submissions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("checklist")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            filterType === "checklist"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Checklists</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("toolbox")}
          className={`flex-1 min-h-[38px] py-1.5 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
            filterType === "toolbox"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Toolbox Logs</span>
        </button>
      </div>

      {/* Foremen Submissions Feed */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider px-1">
          Recent Foreman Reports & Signed PDFs
        </h3>

        {filteredSubmissions.map((sub) => (
          <div
            key={sub.id}
            className="rounded-2xl border border-border bg-card p-3.5 space-y-3 shadow-xs hover:border-primary/40 transition-all"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant={
                      sub.moduleType === "claim_alert"
                        ? "destructive"
                        : sub.moduleType === "toolbox_talk"
                        ? "warning"
                        : "default"
                    }
                    className="text-[9px] h-4"
                  >
                    {sub.moduleType.replace("_", " ").toUpperCase()}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {sub.timestamp}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-foreground leading-snug">{sub.title}</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                  <Building2 className="size-3 text-primary" />
                  {sub.jobSiteName}
                </p>
              </div>

              <Badge variant="success" className="text-[9px] gap-1 shrink-0">
                <CheckCircle2 className="size-2.5" />
                Synced
              </Badge>
            </div>

            <div className="bg-muted/30 p-2.5 rounded-xl border border-border/50 text-[11px] text-muted-foreground space-y-1">
              <div className="flex items-center justify-between text-foreground font-medium">
                <span>Foreman: {sub.foremanName}</span>
                <span className="text-primary font-mono text-[10px]">{sub.recipients[0]}</span>
              </div>
              {sub.data.attendees && (
                <p className="text-[10px]">
                  Attendees ({sub.data.attendees.length}): {sub.data.attendees.join(", ")}
                </p>
              )}
              {sub.data.passedCount !== undefined && (
                <p className="text-[10px]">
                  Results: {sub.data.passedCount} Passed, {sub.data.failedCount} Deficiencies Flagged
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs">
              <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <FileText className="size-3.5" />
                Signed PDF Attached
              </span>

              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  alert(`Downloading Signed Compliance Report PDF: ${sub.title}.pdf`)
                }}
                className="text-xs h-7 gap-1"
              >
                <Download className="size-3" />
                Download PDF
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
