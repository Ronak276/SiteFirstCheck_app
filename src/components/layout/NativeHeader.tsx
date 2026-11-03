import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import {
  Building2,
  ChevronDown,
  WifiOff,
  Briefcase,
  PhoneCall,
} from "lucide-react"

export function NativeHeader() {
  const navigate = useNavigate()
  let appState: any = null
  try {
    appState = useApp()
  } catch {
    return null
  }

  const {
    activeJob,
    setIsJobSheetOpen,
    isOnline,
    role,
    companyName,
    foremanName,
    language,
    t,
  } = appState

  const isBoss = role === "boss"

  // Dynamic user initials from foremanName or role
  const getInitials = () => {
    if (foremanName && foremanName.trim()) {
      const parts = foremanName.trim().split(" ")
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase()
      }
      return parts[0].slice(0, 2).toUpperCase()
    }
    return role === "foreman" ? "SF" : role === "boss" ? "MG" : "AD"
  }

  return (
    <header className="shrink-0 z-30 flex flex-col border-b border-border/60 bg-background/95 backdrop-blur-md px-4 pt-3 pb-3 shadow-2xs w-full max-w-full overflow-hidden space-y-2.5">
      {/* Top Branding Row: RRM Logo + Avatar Button */}
      <div className="flex items-center justify-between gap-2 w-full min-w-0">
        {/* Brand Logo & Role Tag */}
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/ssa_logo.png"
            alt="RRM Safety"
            className="h-8 w-auto object-contain rounded-lg shrink-0 shadow-2xs"
          />
          {isBoss && (
            <Badge className="bg-primary/10 text-primary border border-primary/20 text-[9.5px] font-bold px-2 py-0.5">
              BOSS CONSOLE
            </Badge>
          )}
        </div>

        {/* Quick 1-Tap Emergency SOS Trigger */}
          <button
            type="button"
            onClick={() => navigate("/modules/emergency-info")}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:opacity-90 text-white font-black text-[11px] shadow-xs active:scale-95 transition-all cursor-pointer ring-2 ring-red-500/30 shrink-0"
            title="Jobsite Emergency & Trauma SOS"
          >
            <PhoneCall className="size-3 animate-pulse" />
            <span>SOS</span>
          </button>

          {/* Profile Avatar Trigger Button */}
        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <Badge className="bg-amber-500/15 text-amber-700 border border-amber-500/30 text-[10px] font-bold h-7 px-2 animate-pulse shrink-0">
              <WifiOff className="size-3 mr-1 text-amber-600" />
              <span>{language === "es" ? "Sin Red" : "Offline"}</span>
            </Badge>
          )}

          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="flex size-8.5 items-center justify-center rounded-full bg-primary hover:bg-primary/90 text-white font-black text-xs shadow-xs active:scale-95 transition-all cursor-pointer ring-2 ring-primary/20 shrink-0"
            title="Profile & App Settings"
          >
            <span>{getInitials()}</span>
          </button>
        </div>
      </div>

      {/* Context Pill: For Boss show Company Name, For Foreman show Assigned Job */}
      {isBoss ? (
        <div className="flex items-center justify-between rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Briefcase className="size-4" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-primary">
                Contractor Organization
              </span>
              <h2 className="truncate text-xs font-bold text-foreground leading-snug">
                {companyName}
              </h2>
            </div>
          </div>

          <Badge variant="outline" className="text-[9px] font-bold border-primary/30 text-primary">
            Office Admin
          </Badge>
        </div>
      ) : (
        <div
          onClick={() => setIsJobSheetOpen(true)}
          className="group flex items-center justify-between rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-3 transition-all hover:border-primary/40 hover:bg-primary/15 cursor-pointer shadow-2xs"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Building2 className="size-4.5" />
            </div>
            <div className="min-w-0 flex-1 text-left space-y-0.5">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-[10px] font-black uppercase tracking-wider text-primary whitespace-nowrap">
                  {t.todaysJob}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono font-semibold whitespace-nowrap">
                  #{activeJob.jobNumber}
                </span>
              </div>
              <h2 className="truncate text-xs font-bold text-foreground leading-snug">
                {activeJob.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 pl-2">
            <span className="text-[11px] font-bold text-primary group-hover:underline whitespace-nowrap">
              {t.switchJob}
            </span>
            <ChevronDown className="size-3.5 text-primary transition-transform group-hover:translate-y-0.5" />
          </div>
        </div>
      )}
    </header>
  )
}

