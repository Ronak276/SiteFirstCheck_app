import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
} from "lucide-react"

export function SyncQueueScreen() {
  const {
    isOnline,
    toggleOnlineStatus,
    submissions,
    syncSingleItem,
    syncAllPending,
    pendingCount,
    language,
    t,
  } = useApp()

  const [filterStatus, setFilterStatus] = React.useState<"all" | "pending" | "synced" | "draft">("all")

  const filtered = submissions.filter((s) => {
    if (filterStatus === "pending") return s.syncStatus === "pending"
    if (filterStatus === "synced") return s.syncStatus === "synced"
    if (filterStatus === "draft") return s.syncStatus === "draft"
    return true
  })

  return (
    <div className="p-4 space-y-4 animate-in fade-in duration-200">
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
          onClick={() => setFilterStatus("all")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterStatus === "all"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All ({submissions.length})
        </button>
        <button
          onClick={() => setFilterStatus("pending")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterStatus === "pending"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Pending
        </button>
        <button
          onClick={() => setFilterStatus("draft")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
            filterStatus === "draft"
              ? "bg-background text-foreground shadow-xs font-bold"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Drafts
        </button>
        <button
          onClick={() => setFilterStatus("synced")}
          className={`flex-1 py-1.5 rounded-xl text-center transition-all ${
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
        {filtered.map((item) => {
          const isPending = item.syncStatus === "pending"
          const isDraft = item.syncStatus === "draft"
          const isSynced = item.syncStatus === "synced"

          return (
            <div
              key={item.id}
              className={`p-3.5 rounded-2xl border transition-all space-y-2.5 text-xs ${
                isPending
                  ? "border-amber-500/40 bg-amber-500/5 shadow-xs"
                  : isDraft
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {isSynced ? (
                      <Badge variant="success" className="text-[9px] gap-1">
                        <CheckCircle2 className="size-2.5" /> Synced to Server
                      </Badge>
                    ) : isPending ? (
                      <Badge variant="warning" className="text-[9px] gap-1 animate-pulse">
                        <Clock className="size-2.5" /> Pending Sync Queue
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[9px] gap-1 border-primary/30 text-primary">
                        <Database className="size-2.5" /> Local Draft Saved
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

                {!isSynced && isOnline && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => syncSingleItem(item.id)}
                    className="text-xs h-7 gap-1 border-primary/30 text-primary hover:bg-primary/10 shrink-0"
                  >
                    <RefreshCw className="size-3" />
                    Sync
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[10px] text-muted-foreground">
                <span>Foreman: {item.foremanName}</span>
                <span>Recipients: {item.recipients.length} destinations</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
