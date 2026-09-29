import * as React from "react"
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
    <div className="p-4 space-y-4 animate-in fade-in duration-200">
      {/* Boss Portal Header Card */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-slate-800 p-4 text-white shadow-xl border border-slate-700">
        <div className="flex items-center justify-between mb-2">
          <Badge className="bg-primary/20 text-primary border border-primary/30 text-[10px]">
            MANAGEMENT COMPLIANCE CONSOLE
          </Badge>
          <span className="text-xs text-slate-400 font-mono">Real-time Feed</span>
        </div>
        <h2 className="text-base font-bold tracking-tight text-white">{companyName}</h2>
        <p className="text-xs text-slate-300 mt-1">
          Field Safety Logs, Foreman Signed PDFs & Compliance Audits
        </p>

        {/* High-Level Metrics */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-700/80 text-center">
          <div>
            <span className="text-lg font-black text-emerald-400">98.5%</span>
            <p className="text-[10px] text-slate-400">Safety Score</p>
          </div>
          <div>
            <span className="text-lg font-black text-white">{jobsites.length}</span>
            <p className="text-[10px] text-slate-400">Active Jobsites</p>
          </div>
          <div>
            <span className="text-lg font-black text-amber-400">2</span>
            <p className="text-[10px] text-slate-400">Cert Expirations</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
        <button
          onClick={() => setFilterType("all")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterType === "all"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All Feeds ({submissions.length})
        </button>
        <button
          onClick={() => setFilterType("checklist")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterType === "checklist"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Checklists
        </button>
        <button
          onClick={() => setFilterType("toolbox")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterType === "toolbox"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Toolbox Logs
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
