import { useNavigate, useLocation } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import {
  Building2,
  ChevronDown,
  WifiOff,
  PhoneCall,
  MapPin,
} from "lucide-react"

export function NativeHeader() {
  const navigate = useNavigate()
  const location = useLocation()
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
  const isSettingsPage = location.pathname === "/settings"
  const jobAddress = [activeJob?.address, activeJob?.cityStateZip].filter(Boolean).join(", ")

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
      {/* Row 1: SiteFirstCheck Brand Row + Quick Status/SOS/Profile */}
      <div className="flex items-center justify-between gap-2 w-full min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/?tab=home")}
            className="flex items-center shrink-0 cursor-pointer dark:bg-white dark:px-2 dark:py-1 dark:rounded-lg"
            aria-label="SiteFirstCheck Home"
          >
            <img
              src="/sitefirstcheck_logo.png"
              alt="SiteFirstCheck"
              className={role === "superintendent" ? "h-8 max-w-[32vw] object-contain sm:h-9" : "h-8 sm:h-9 w-auto object-contain"}
            />
          </button>
          {(isBoss || role === "superintendent") && (
            <Badge className="bg-primary/10 text-primary border border-primary/20 text-[9.5px] font-bold px-2 py-0.5 shrink-0">
              {isBoss ? "BOSS CONSOLE" : language === "es" ? "Superintendente" : "Superintendent"}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isOnline && (
            <Badge className="bg-amber-500/15 text-amber-700 border border-amber-500/30 text-[10px] font-bold h-7 px-2 animate-pulse shrink-0">
              <WifiOff className="size-3 mr-1 text-amber-600" />
              <span>{language === "es" ? "Sin Red" : "Offline"}</span>
            </Badge>
          )}

          <button
            type="button"
            onClick={() => navigate("/modules/emergency-info")}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:opacity-90 text-white font-black text-[11px] shadow-xs active:scale-95 transition-all cursor-pointer ring-2 ring-red-500/30 shrink-0"
            title="Jobsite Emergency & Trauma SOS"
          >
            <PhoneCall className="size-3 animate-pulse" />
            <span>SOS</span>
          </button>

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

      {/* Row 2: Job Header (Customer Company, Active Jobsite Name, Street Address & Switch Job) */}
      {!isSettingsPage && (
        <button
          type="button"
          onClick={() => setIsJobSheetOpen(true)}
          className="group w-full rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-3 transition-all hover:border-primary/40 hover:bg-primary/15 cursor-pointer shadow-2xs text-left space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-primary truncate">
                {companyName || "Titan Concrete & Masonry Contractors LLC"}
              </span>
              {activeJob?.jobNumber && (
                <span className="text-[10px] text-muted-foreground font-mono font-semibold shrink-0">
                  #{activeJob.jobNumber}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[11px] font-bold text-primary group-hover:underline whitespace-nowrap">
                {t.switchJob}
              </span>
              <ChevronDown className="size-3.5 text-primary transition-transform group-hover:translate-y-0.5" />
            </div>
          </div>

          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs mt-0.5">
              <Building2 className="size-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-xs font-bold text-foreground leading-snug line-clamp-2">
                {activeJob?.name || "Assigned Project Site"}
              </h2>
              {jobAddress && (
                <p className="text-[10.5px] text-muted-foreground flex items-start gap-1 leading-snug">
                  <MapPin className="size-3 text-primary/80 shrink-0 mt-0.5" />
                  <span>{jobAddress}</span>
                </p>
              )}
            </div>
          </div>
        </button>
      )}
    </header>
  )
}

