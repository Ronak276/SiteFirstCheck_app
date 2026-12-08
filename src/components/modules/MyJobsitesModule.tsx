import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { useAppSelector } from "@/store"
import { parseAssignedTrades } from "@/data/checklistV4Constants"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  User,
} from "lucide-react"

export function MyJobsitesModule() {
  const navigate = useNavigate()
  const { allSiteTemplates, setupStates, isV4Site } = useAppSelector(
    (state) => state.checklist
  )
  const {
    closeModule,
    openModule,
    jobsites,
    activeJob,
    setActiveJobId,
    companyName,
    language,
    showToast,
  } = useApp()

  const handleActivate = (jobId: string, jobName: string) => {
    setActiveJobId(jobId)
    showToast(
      language === "es" ? "Obra Activa Actualizada" : "Active Jobsite Updated",
      `${jobName} will now carry through to all forms and emergency info.`,
      "success"
    )
  }

  const activeSetupStats = React.useMemo(() => {
    const setupItems = allSiteTemplates.filter(
      (i) => i.checklistPhase === "one_time_setup" || i.triggerType === "scheduled_renewal"
    )
    const stateMap = new Map(setupStates.map((s) => [s.templateItemId, s]))
    const completed = setupItems.filter(
      (i) => stateMap.get(i.id)?.status === "completed"
    ).length
    return { total: setupItems.length, completed }
  }, [allSiteTemplates, setupStates])

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-14">
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
        <Badge variant="outline" className="text-[10px] font-mono font-bold border-primary/30 text-primary">
          {jobsites.length} {language === "es" ? "Obras" : "Jobsites"}
        </Badge>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/12 via-primary/5 to-card p-4 space-y-1.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-foreground tracking-tight">
              {language === "es" ? "Mis Obras" : "My Jobsites"}
            </h2>
            <p className="text-xs text-muted-foreground truncate">
              {companyName}
            </p>
          </div>
        </div>
      </div>

      {/* Jobsite Cards */}
      <div className="space-y-3">
        {jobsites.map((site) => {
          const isActive = site.id === activeJob.id
          const fullAddress = [site.address, site.cityStateZip].filter(Boolean).join(", ")

          return (
            <div
              key={site.id}
              className={`rounded-3xl border p-4 space-y-3 shadow-2xs transition-all ${
                isActive
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border/80 bg-card"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                      #{site.jobNumber}
                    </span>
                    {parseAssignedTrades(site.assignedTrades, site.trade).map((tr) => (
                      <span
                        key={tr}
                        className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md"
                      >
                        {tr}
                      </span>
                    ))}
                    {isActive && isV4Site && activeSetupStats.total > 0 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          activeSetupStats.completed === activeSetupStats.total
                            ? "bg-emerald-500/15 text-emerald-700"
                            : "bg-amber-500/15 text-amber-700"
                        }`}
                      >
                        Setup: {activeSetupStats.completed}/{activeSetupStats.total} Ready
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-foreground leading-snug">
                    {site.name}
                  </h3>
                  {fullAddress && (
                    <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" />
                      <span>{fullAddress}</span>
                    </p>
                  )}
                </div>

                {isActive && (
                  <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold shrink-0 gap-1">
                    <CheckCircle2 className="size-3" />
                    <span>Active</span>
                  </Badge>
                )}
              </div>

              {(site.superintendent || site.gcCompany) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border/50 text-[11px]">
                  {site.superintendent && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1 truncate">
                        <User className="size-3 shrink-0" />
                        <span className="truncate">Super: {site.superintendent}</span>
                      </span>
                      {site.superPhone && (
                        <a
                          href={`tel:${site.superPhone}`}
                          className="text-primary font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Phone className="size-3" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  )}
                  {site.gcCompany && (
                    <div className="text-muted-foreground truncate">
                      GC: <span className="font-semibold text-foreground">{site.gcCompany}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                {!isActive ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleActivate(site.id, site.name)}
                    className="flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {language === "es" ? "Seleccionar esta Obra" : "Set as Active Job"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openModule("emergency_info")}
                    className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <ShieldAlert className="size-3.5" />
                    <span>{language === "es" ? "Info de Emergencia" : "Emergency Info"}</span>
                  </Button>
                )}
                {isActive && isV4Site && activeSetupStats.total > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/modules/jobsite-setup")}
                    className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                  >
                    <ClipboardCheck className="size-3.5" />
                    <span>Pre-Work Setup</span>
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
