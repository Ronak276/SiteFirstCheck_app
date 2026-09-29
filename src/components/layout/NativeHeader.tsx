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
    <header className="sticky top-0 z-30 flex flex-col border-b border-border/70 bg-background/95 backdrop-blur-md px-4 pt-3 pb-3 shadow-2xs">
      {/* Top Utility Row: Role Badge + Language + Online Switch + Emergency Trigger */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Badge
            variant={role === "foreman" ? "default" : role === "boss" ? "info" : "warning"}
            className="text-[11px] font-semibold h-6 cursor-pointer hover:opacity-90 shadow-2xs transition-all active:scale-95"
            onClick={() => {
              if (role === "foreman") setRole("boss")
              else if (role === "boss") setRole("super_admin")
              else setRole("foreman")
            }}
          >
            <UserCheck className="size-3 mr-1" />
            {role === "foreman" ? t.foreman : role === "boss" ? t.boss : t.superAdmin}
          </Badge>

          {/* Quick Language Switcher */}
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setLanguage(language === "en" ? "es" : "en")}
            className="h-6 px-2 text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/60 gap-1 rounded-full"
          >
            <Globe className="size-3 text-primary" />
            {language.toUpperCase()}
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Online / Offline Simulator Toggle */}
          <button
            type="button"
            onClick={toggleOnlineStatus}
            title="Click to simulate offline connectivity"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
              isOnline
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 animate-pulse"
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="size-3" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="size-3" />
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
              className="h-6 px-2 text-[10px] bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 gap-1 rounded-full animate-in zoom-in-50"
            >
              <RefreshCw className="size-2.5 animate-spin" />
              <span>{pendingCount}</span>
            </Button>
          )}

          {/* 1-Tap Emergency Trigger */}
          <Button
            variant="destructive"
            size="xs"
            onClick={() => openModule("emergency_info")}
            className="h-6 px-2.5 text-[10px] font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-700 text-white gap-1 rounded-full shadow-xs active:scale-95"
          >
            <AlertTriangle className="size-3 animate-pulse" />
            911
          </Button>
        </div>
      </div>

      {/* Main Today's Job Context Pill */}
      <div
        onClick={() => setIsJobSheetOpen(true)}
        className="group flex items-center justify-between rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-2.5 transition-all hover:border-primary/45 hover:bg-primary/15 cursor-pointer shadow-2xs"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Building2 className="size-4" />
          </div>
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                {t.todaysJob}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono font-medium">
                #{activeJob.jobNumber}
              </span>
            </div>
            <h2 className="truncate text-xs font-bold text-foreground leading-tight">
              {activeJob.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pl-2">
          <span className="text-[11px] font-semibold text-primary group-hover:underline">
            {t.switchJob}
          </span>
          <ChevronDown className="size-3.5 text-primary transition-transform group-hover:translate-y-0.5" />
        </div>
      </div>
    </header>
  )
}
