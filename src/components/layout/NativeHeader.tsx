import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Building2,
  ChevronDown,
  Wifi,
  WifiOff,
  RefreshCw,
  Globe,
  AlertTriangle,
  UserCheck,
} from "lucide-react"

export function NativeHeader() {
  const {
    activeJob,
    setIsJobSheetOpen,
    isOnline,
    toggleOnlineStatus,
    pendingCount,
    syncAllPending,
    language,
    setLanguage,
    role,
    setRole,
    openModule,
    t,
  } = useApp()

  return (
    <header className="shrink-0 z-30 flex flex-col border-b border-border/60 bg-background/95 backdrop-blur-md px-4 pt-3 pb-3 shadow-2xs w-full max-w-full overflow-hidden space-y-2.5">
      {/* Top Utility Row: Role Badge + Language + Online Switch + Emergency Trigger */}
      <div className="flex items-center justify-between gap-2 w-full min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant={role === "foreman" ? "default" : role === "boss" ? "info" : "warning"}
            className="text-[11px] font-bold h-7 px-3 cursor-pointer hover:opacity-90 shadow-2xs transition-all active:scale-95 shrink-0 rounded-full gap-1.5"
            onClick={() => {
              if (role === "foreman") setRole("boss")
              else if (role === "boss") setRole("super_admin")
              else setRole("foreman")
            }}
          >
            <UserCheck className="size-3.5 shrink-0" />
            <span className="truncate max-w-[95px]">{role === "foreman" ? t.foreman : role === "boss" ? t.boss : t.superAdmin}</span>
          </Badge>

          {/* Quick Language Switcher */}
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setLanguage(language === "en" ? "es" : "en")}
            className="h-7 px-2.5 text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/70 gap-1 rounded-full shrink-0 border border-border/40"
          >
            <Globe className="size-3 text-primary shrink-0" />
            {language.toUpperCase()}
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Online / Offline Simulator Toggle */}
          <button
            type="button"
            onClick={toggleOnlineStatus}
            title="Click to simulate offline connectivity"
            className={`inline-flex items-center gap-1.5 px-3 h-7 rounded-full text-[10.5px] font-bold transition-all shrink-0 ${
              isOnline
                ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/25"
                : "bg-amber-500/15 text-amber-700 border border-amber-500/30 animate-pulse"
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="size-3 shrink-0 text-emerald-600" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="size-3 shrink-0 text-amber-600" />
                <span>Offline</span>
              </>
            )}
          </button>

          {/* Pending Sync Badge */}
          {pendingCount > 0 && (
            <Button
              variant="outline"
              size="xs"
              onClick={syncAllPending}
              className="h-7 px-2.5 text-[10.5px] font-bold bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 gap-1 rounded-full animate-in zoom-in-50 shrink-0"
            >
              <RefreshCw className="size-2.5 animate-spin shrink-0" />
              <span>{pendingCount}</span>
            </Button>
          )}

          {/* 1-Tap Emergency Trigger */}
          <Button
            variant="destructive"
            size="xs"
            onClick={() => openModule("emergency_info")}
            className="h-7 px-3 text-[10.5px] font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-700 text-white gap-1 rounded-full shadow-xs active:scale-95 shrink-0"
          >
            <AlertTriangle className="size-3 animate-pulse shrink-0" />
            911
          </Button>
        </div>
      </div>

      {/* Main Today's Job Context Pill */}
      <div
        onClick={() => setIsJobSheetOpen(true)}
        className="group flex items-center justify-between rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-3 transition-all hover:border-primary/40 hover:bg-primary/15 cursor-pointer shadow-2xs"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Building2 className="size-4.5" />
          </div>
          <div className="min-w-0 text-left space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                {t.todaysJob}
              </span>
              <span className="text-[10.5px] text-muted-foreground font-mono font-semibold">
                #{activeJob.jobNumber}
              </span>
            </div>
            <h2 className="truncate text-xs font-bold text-foreground leading-snug">
              {activeJob.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pl-3">
          <span className="text-[11px] font-bold text-primary group-hover:underline">
            {t.switchJob}
          </span>
          <ChevronDown className="size-3.5 text-primary transition-transform group-hover:translate-y-0.5" />
        </div>
      </div>
    </header>
  )
}
