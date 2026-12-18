import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Users,
  Search,
  X,
  Phone,
  Award,
  Calendar,
  MapPin,
} from "lucide-react"

export function MyCrewModule() {
  const {
    closeModule,
    openModule,
    crew,
    activeJob,
    companyName,
    language,
  } = useApp()

  const [searchQuery, setSearchQuery] = React.useState("")
  const [scope, setScope] = React.useState<"site" | "all">("site")

  const siteCrew = React.useMemo(
    () => crew.filter((w) => w.jobSiteId === activeJob.id),
    [crew, activeJob.id]
  )

  const baseList = scope === "site" && siteCrew.length > 0 ? siteCrew : crew

  const filteredCrew = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return baseList
    return baseList.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.role || "").toLowerCase().includes(q) ||
        (w.trade || "").toLowerCase().includes(q)
    )
  }, [baseList, searchQuery])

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
          {filteredCrew.length} {language === "es" ? "Trabajadores" : "Workers"}
        </Badge>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/12 via-primary/5 to-card p-4 space-y-2 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0">
            <Users className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-foreground tracking-tight">
              {language === "es" ? "Mi Cuadrilla" : "My Crew"}
            </h2>
            <p className="text-xs text-muted-foreground truncate">
              {companyName} • {activeJob.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => openModule("worker_attendance")}
            className="h-8 rounded-xl text-[11px] font-bold gap-1.5 flex-1 cursor-pointer"
          >
            <Calendar className="size-3.5 text-primary" />
            <span>{language === "es" ? "Asistencia" : "Attendance"}</span>
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => openModule("certifications")}
            className="h-8 rounded-xl text-[11px] font-bold gap-1.5 flex-1 cursor-pointer"
          >
            <Award className="size-3.5 text-sky-600" />
            <span>{language === "es" ? "Certificaciones" : "Certifications"}</span>
          </Button>
        </div>
      </div>

      {/* Scope Toggle & Search */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setScope("site")}
            className={`py-1.5 rounded-lg transition-all cursor-pointer ${
              scope === "site"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? `Obra Activa (${siteCrew.length})` : `Active Jobsite (${siteCrew.length})`}
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`py-1.5 rounded-lg transition-all cursor-pointer ${
              scope === "all"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? `Toda la Empresa (${crew.length})` : `All Company (${crew.length})`}
          </button>
        </div>

        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === "es" ? "Buscar por nombre o oficio..." : "Search crew by name or role..."}
            className={`w-full h-9 pl-8 ${searchQuery ? "pr-9" : "pr-3"} text-xs bg-card border border-border/80 rounded-xl text-foreground focus:outline-hidden focus:border-primary`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Crew Cards */}
      {filteredCrew.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-border text-center space-y-1">
          <p className="text-xs font-bold text-foreground">
            {language === "es" ? "No se encontraron trabajadores" : "No crew members found"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {language === "es" ? "Intenta otro filtro o búsqueda." : "Try clearing your search or switching to All Company."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredCrew.map((worker) => (
            <div
              key={worker.id}
              className="rounded-2xl border border-border/80 bg-card p-3.5 flex items-center justify-between gap-3 shadow-2xs"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-foreground truncate">
                    {worker.name}
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-bold px-1.5 py-0 ${
                      worker.active !== false
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {worker.active !== false ? (language === "es" ? "Activo" : "Active") : (language === "es" ? "Inactivo" : "Inactive")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {worker.role || worker.trade || "Field Crew"}
                </p>
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Award className="size-3 text-sky-600" />
                    {worker.certifications?.length || 0} Certs
                  </span>
                  {worker.jobSiteId && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="size-3 text-primary" />
                      {worker.jobSiteId === activeJob.id ? activeJob.jobNumber : worker.jobSiteId}
                    </span>
                  )}
                </div>
              </div>

              {worker.phone && (
                <a
                  href={`tel:${worker.phone}`}
                  className="size-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center shrink-0 transition-colors"
                  title={`Call ${worker.name}`}
                >
                  <Phone className="size-4" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
