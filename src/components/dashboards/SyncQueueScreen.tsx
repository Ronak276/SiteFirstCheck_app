import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { openReportPrintPreview } from "@/lib/pdfGenerator"
import {
  RefreshCw,
  Wifi,
  WifiOff,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle,
  Database,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
} from "lucide-react"

export function SyncQueueScreen() {
  const navigate = useNavigate()
  const {
    activeJob,
    isOnline,
    toggleOnlineStatus,
    submissions,
    syncSingleItem,
    syncAllPending,
    retrySubmissionEmail,
    pendingCount,
    language,
    t,
  } = useApp()

  const [filterStatus, setFilterStatus] = React.useState<"all" | "pending" | "failed" | "synced" | "draft">("all")

  const failedCount = submissions.filter((s) => s.syncStatus === "failed").length

  const filtered = submissions.filter((s) => {
    if (filterStatus === "pending") return s.syncStatus === "pending"
    if (filterStatus === "failed") return s.syncStatus === "failed"
    if (filterStatus === "synced") return s.syncStatus === "synced"
    if (filterStatus === "draft") return s.syncStatus === "draft"
    return true
  })

  return (
    <div className="p-4 space-y-4 animate-in fade-in duration-200 pb-16">
      {/* Offline Status & Connectivity Simulator Card */}
      <div
        className={`p-4 rounded-3xl border transition-all text-xs space-y-3 ${
          isOnline
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200"
            : "border-amber-500/40 bg-amber-500/15 text-amber-950 dark:text-amber-200"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="size-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <WifiOff className="size-5 text-amber-600 dark:text-amber-400 animate-pulse" />
            )}
            <div>
              <h3 className="font-bold text-sm">
                {isOnline ? t.statusOnline : t.statusOffline}
              </h3>
              <p className="text-[11px] opacity-85">
                {isOnline
                  ? "Device connected. All local forms and signatures are synced with cloud servers."
                  : "No cellular coverage. Submissions and signatures are queued in local phone storage."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-[11px] font-medium">
            Simulate Field Connectivity:
          </span>
          <Button
            size="xs"
            variant={isOnline ? "outline" : "default"}
            onClick={toggleOnlineStatus}
            className="text-xs h-7 gap-1"
          >
            {isOnline ? "Switch to Offline Mode" : "Restore Cellular Service"}
          </Button>
        </div>
      </div>

      {/* Sync Queue Summary & Action */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            Offline Storage & Submission Queue
          </h3>
          <p className="text-[11px] text-muted-foreground">
            {pendingCount} items waiting for sync
          </p>
        </div>

        {pendingCount > 0 && (
          <Button
            size="xs"
            onClick={syncAllPending}
            disabled={!isOnline}
            className="text-xs gap-1.5 shadow-md"
          >
            <RefreshCw className="size-3" />
            {t.syncNow}
          </Button>
        )}
      </div>

      {/* Segmented Filter */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
            filterStatus === "all"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All ({submissions.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("pending")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
            filterStatus === "pending"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Pending
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("failed")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
            filterStatus === "failed"
              ? "bg-background text-destructive shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Failed{failedCount > 0 ? ` (${failedCount})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("draft")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
            filterStatus === "draft"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Drafts
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("synced")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
            filterStatus === "synced"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Synced
        </button>
      </div>

      {/* Submission Queue Items List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-3xl border border-dashed border-border text-center space-y-2 bg-muted/20">
            <Database className="size-8 text-muted-foreground mx-auto opacity-50" />
            <h4 className="text-xs font-bold text-foreground">No Submissions in this Filter</h4>
            <p className="text-[11px] text-muted-foreground">
              Saved drafts and queued forms will appear here in local storage.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isPending = item.syncStatus === "pending"
            const isFailed = item.syncStatus === "failed"
            const isDraft = item.syncStatus === "draft"
            const isSynced = item.syncStatus === "synced"
            const isEmailFailed = isSynced && item.emailStatus === "failed"

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-all space-y-2.5 text-xs ${
                  isFailed
                    ? "border-destructive/40 bg-destructive/5 shadow-xs"
                    : isPending
                    ? "border-amber-500/40 bg-amber-500/5 shadow-xs"
                    : isDraft
                    ? "border-primary/40 bg-primary/5"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      {isSynced ? (
                        <Badge variant="success" className="text-[9px] gap-1">
                          <CheckCircle2 className="size-2.5" /> Synced to Server
                        </Badge>
                      ) : isFailed ? (
                        <Badge variant="destructive" className="text-[9px] gap-1">
                          <AlertCircle className="size-2.5" /> Upload Failed
                        </Badge>
                      ) : isPending ? (
                        <Badge variant="warning" className="text-[9px] gap-1 animate-pulse">
                          <Clock className="size-2.5" /> Pending Sync Queue
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[9px] gap-1 border-primary/30 text-primary font-bold">
                          <Database className="size-2.5" /> Local Draft Saved
                        </Badge>
                      )}
                      {isEmailFailed && (
                        <Badge variant="warning" className="text-[9px] gap-1">
                          <AlertCircle className="size-2.5" /> Email Failed
                        </Badge>
                      )}
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {item.timestamp}
                      </span>
                    </div>

                    <h4 className="font-bold text-foreground leading-snug">{item.title}</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Job: {item.jobSiteName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isDraft && (
                      <Button
                        size="xs"
                        onClick={() => {
                          if (item.moduleType === "daily_checklist") {
                            navigate(`/modules/daily-checklist?resumeDraft=true&draftId=${encodeURIComponent(item.id)}`)
                          } else if (item.moduleType === "toolbox_talk") {
                            navigate(`/modules/toolbox-talk?draftId=${encodeURIComponent(item.id)}`)
                          }
                        }}
                        className="text-xs h-7 gap-1 bg-primary text-primary-foreground font-bold hover:bg-primary/90 shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="size-3" />
                        Resume Draft
                      </Button>
                    )}

                    {!isSynced && !isDraft && isOnline && (
                      <Button
                        variant={isFailed ? "destructive" : "outline"}
                        size="xs"
                        onClick={() => syncSingleItem(item.id)}
                        className={`text-xs h-7 gap-1 shrink-0 cursor-pointer ${
                          isFailed ? "" : "border-primary/30 text-primary hover:bg-primary/10"
                        }`}
                      >
                        <RefreshCw className="size-3" />
                        {isFailed ? "Retry" : "Sync"}
                      </Button>
                    )}

                    {isEmailFailed && isOnline && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => retrySubmissionEmail(item.id)}
                        className="text-xs h-7 gap-1 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 shrink-0 cursor-pointer"
                      >
                        <RefreshCw className="size-3" />
                        Retry Email
                      </Button>
                    )}

                    {isSynced && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => openReportPrintPreview(item, activeJob, item.signatureUri)}
                        className="text-xs h-7 gap-1 text-primary border-primary/30 hover:bg-primary/10 shrink-0 font-bold cursor-pointer"
                      >
                        <FileText className="size-3" />
                        View PDF
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px] text-muted-foreground">
                  <span>Foreman: {item.foremanName}</span>
                  <span>Recipients: {item.recipients?.length || 1} destinations</span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
