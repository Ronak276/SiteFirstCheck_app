import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Building2, User, Phone, CheckCircle2, ShieldAlert } from "lucide-react"

export function JobSelectorSheet() {
  const {
    jobsites,
    activeJob,
    setActiveJobId,
    isJobSheetOpen,
    setIsJobSheetOpen,
    language,
    showToast,
  } = useApp()

  const handleSelectJob = (id: string) => {
    const target = jobsites.find(j => j.id === id)
    setActiveJobId(id)
    setIsJobSheetOpen(false)
    if (target) {
      showToast("Job Context Updated", `Active site switched to ${target.name}.`, "info")
    }
  }

  return (
    <Sheet open={isJobSheetOpen} onOpenChange={setIsJobSheetOpen} side="bottom">
      <SheetHeader>
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Building2 className="size-5" />
          </div>
          <div>
            <SheetTitle>
              {language === "es" ? "Seleccionar Proyecto de Hoy" : "Select Today's Jobsite"}
            </SheetTitle>
            <SheetDescription>
              {language === "es"
                ? "Elige la obra activa para reutilizar automáticamente la dirección, GC y cuadrilla"
                : "Choose your active jobsite to auto-fill address, GC details & safety info across all forms"}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="space-y-3 py-2">
        {jobsites.map((job) => {
          const isSelected = job.id === activeJob.id
          const isCompleted = job.status === "completed"

          return (
            <div
              key={job.id}
              onClick={() => !isCompleted && handleSelectJob(job.id)}
              className={`relative rounded-2xl border p-4 transition-all text-left ${
                isCompleted
                  ? "opacity-50 bg-muted/20 border-border cursor-not-allowed"
                  : isSelected
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20 cursor-pointer shadow-xs"
                  : "border-border bg-card hover:bg-muted/40 cursor-pointer"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-foreground">{job.name}</h4>
                    {isSelected && (
                      <Badge variant="default" className="text-[10px] h-5 gap-1">
                        <CheckCircle2 className="size-3" />
                        {language === "es" ? "Activo Hoy" : "Selected"}
                      </Badge>
                    )}
                    {isCompleted && (
                      <Badge variant="secondary" className="text-[10px] h-5">
                        {language === "es" ? "Completado" : "Completed / Inactive"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="size-3.5 text-primary shrink-0" />
                    {job.address}, {job.cityStateZip}
                  </p>
                </div>
                <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                  {job.jobNumber}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-border/60 text-xs">
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Superintendent:
                  </span>
                  <p className="font-medium text-foreground flex items-center gap-1 mt-0.5">
                    <User className="size-3 text-muted-foreground" />
                    {job.superintendent}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    General Contractor:
                  </span>
                  <p className="font-medium text-foreground truncate mt-0.5">
                    {job.gcCompany}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground bg-background/60 px-3 py-1.5 rounded-lg border border-border/40">
                <span className="flex items-center gap-1">
                  <ShieldAlert className="size-3 text-amber-600" />
                  {job.emergencyHospital.name.split("-")[0]}
                </span>
                <span className="font-medium text-primary">
                  {job.emergencyHospital.distanceMiles} mi away
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}
