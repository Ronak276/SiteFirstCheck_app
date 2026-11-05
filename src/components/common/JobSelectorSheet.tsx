import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import {
  MapPin,
  Building2,
  HardHat,
  Hospital,
  Check,
  CheckCircle2,
  Sparkles,
} from "lucide-react"

export function JobSelectorSheet() {
  let appState: any = null
  try {
    appState = useApp()
  } catch {
    return null
  }
  if (!appState) return null

  const {
    jobsites,
    activeJob,
    setActiveJobId,
    isJobSheetOpen,
    setIsJobSheetOpen,
    language,
    showToast,
  } = appState

  const handleSelectJob = (id: string) => {
    const target = jobsites.find((j: any) => j.id === id)
    setActiveJobId(id)
    setIsJobSheetOpen(false)
    if (target) {
      showToast(
        language === "es" ? "Obra Actualizada" : "Active Jobsite Selected",
        `${target.name}`,
        "info"
      )
    }
  }

  return (
    <Sheet open={isJobSheetOpen} onOpenChange={setIsJobSheetOpen} side="bottom">
      <SheetHeader className="mb-3">
        <div className="flex items-center gap-2.5">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Building2 className="size-5" />
          </div>
          <div>
            <SheetTitle className="text-base font-bold text-foreground">
              {language === "es" ? "Seleccionar Proyecto de Hoy" : "Select Active Jobsite"}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground mt-0.5">
              {language === "es"
                ? "Todos los formularios de seguridad y rutas de emergencia se sincronizan con esta obra."
                : "All safety checklists, crew logs, and emergency routes sync to this location."}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="space-y-3 py-1">
        {jobsites.map((job: any) => {
          const isSelected = job.id === activeJob?.id
          const isCompleted = job.status === "completed"

          return (
            <div
              key={job.id}
              onClick={() => !isCompleted && handleSelectJob(job.id)}
              className={`group relative rounded-2xl border transition-all text-left p-4 cursor-pointer overflow-hidden ${
                isCompleted
                  ? "opacity-50 bg-muted/20 border-border cursor-not-allowed"
                  : isSelected
                  ? "border-primary/50 bg-gradient-to-b from-primary/[0.05] to-transparent ring-1 ring-primary/20 shadow-sm"
                  : "border-border/70 bg-card hover:border-primary/30 hover:bg-muted/20 hover:shadow-xs active:scale-[0.99]"
              }`}
            >
              {/* Top Row: Title & Selection Radio Pill */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-foreground leading-snug tracking-tight">
                    {job.name}
                  </h4>
                  {/* Badges strip */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="font-mono text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                      #{job.jobNumber}
                    </span>
                    {job.trade && (
                      <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                        {job.trade}
                      </span>
                    )}
                    {isSelected && (
                      <span className="text-[10px] font-bold text-primary flex items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-md">
                        <Sparkles className="size-2.5" />
                        {language === "es" ? "Activo Hoy" : "Active Today"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Selection Circle Icon */}
                <div className="shrink-0 mt-0.5">
                  {isSelected ? (
                    <div className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                      <Check className="size-3.5 stroke-[2.5]" />
                    </div>
                  ) : (
                    <div className="size-6 rounded-full border-2 border-muted-foreground/30 group-hover:border-primary/50 transition-colors" />
                  )}
                </div>
              </div>

              {/* Physical Location */}
              <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5 text-primary shrink-0" />
                <span className="truncate">
                  {job.address}, {job.cityStateZip}
                </span>
              </div>

              {/* Divider */}
              <div className="border-t border-border/60 my-3" />

              {/* Leadership & GC Details */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-6 rounded-md bg-muted/60 flex items-center justify-center shrink-0 text-muted-foreground">
                    <HardHat className="size-3.5" />
                  </div>
                  <div className="min-w-0 truncate">
                    <span className="text-[9.5px] uppercase font-semibold text-muted-foreground/70 block">
                      Superintendent
                    </span>
                    <span className="font-semibold text-foreground truncate block">
                      {job.superintendent || "Site Lead"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-6 rounded-md bg-muted/60 flex items-center justify-center shrink-0 text-muted-foreground">
                    <Building2 className="size-3.5" />
                  </div>
                  <div className="min-w-0 truncate">
                    <span className="text-[9.5px] uppercase font-semibold text-muted-foreground/70 block">
                      General Contractor
                    </span>
                    <span className="font-semibold text-foreground truncate block">
                      {job.gcCompany || "Prime Contractor"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sleek Designated Trauma Center Strip */}
              {job.emergencyHospital && (
                <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-muted/30 border border-border/50 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Hospital className="size-3.5 text-destructive shrink-0" />
                    <span className="truncate text-foreground font-medium">
                      {job.emergencyHospital.name}
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] font-semibold text-primary shrink-0">
                    {job.emergencyHospital.distanceMiles || 1.5} mi away
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}
