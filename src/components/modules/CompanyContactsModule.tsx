import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Phone,
  Mail,
  Building2,
  User,
  ShieldCheck,
  Calendar,
  ShieldAlert,
  Hospital,
} from "lucide-react"

export function CompanyContactsModule() {
  const {
    closeModule,
    openModule,
    companyName,
    foremanName,
    foremanEmail,
    bossEmail,
    brokerDisplay,
    brokerEmail,
    activeJob,
    language,
  } = useApp()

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
      </div>

      {/* Header */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/12 via-primary/5 to-card p-4 space-y-1 shadow-2xs">
        <h2 className="text-base font-black text-foreground tracking-tight">
          {language === "es" ? "Contactos de la Empresa" : "Company Contacts"}
        </h2>
        <p className="text-xs text-muted-foreground truncate">
          {companyName} • {activeJob.name}
        </p>
      </div>

      {/* Customer Company Contacts */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 space-y-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Building2 className="size-4 text-primary" />
          <span>{language === "es" ? "Equipo de la Empresa" : "Company Management & Field Lead"}</span>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-foreground truncate">{companyName}</p>
              <p className="text-[11px] text-muted-foreground truncate">{language === "es" ? "Gerencia / Oficina:" : "Management / Office:"} {bossEmail}</p>
            </div>
            <a
              href={`mailto:${bossEmail}`}
              className="size-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center shrink-0"
              title="Email Management"
            >
              <Mail className="size-4" />
            </a>
          </div>

          <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-foreground truncate">{foremanName}</p>
              <p className="text-[11px] text-muted-foreground truncate">{language === "es" ? "Capataz de Obra" : "Site Foreman"} • {foremanEmail}</p>
            </div>
            <a
              href={`mailto:${foremanEmail}`}
              className="size-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center shrink-0"
              title="Email Foreman"
            >
              <Mail className="size-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Active Jobsite Contacts */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <User className="size-4 text-primary" />
            <span>{language === "es" ? "Supervisión de Obra" : "Active Jobsite Contacts"}</span>
          </div>
          <Badge variant="outline" className="text-[9.5px] font-mono">
            #{activeJob.jobNumber}
          </Badge>
        </div>

        <div className="space-y-2.5 text-xs">
          {activeJob.superintendent && (
            <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-foreground truncate">{activeJob.superintendent}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {language === "es" ? "Superintendente de Obra" : "Jobsite Superintendent"} • {activeJob.superPhone || (language === "es" ? "En obra" : "On-site")}
                </p>
              </div>
              {activeJob.superPhone && (
                <a
                  href={`tel:${activeJob.superPhone}`}
                  className="size-9 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0"
                  title="Call Superintendent"
                >
                  <Phone className="size-4" />
                </a>
              )}
            </div>
          )}

          {activeJob.gcCompany && (
            <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-foreground truncate">{activeJob.gcCompany}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  GC Contact: {activeJob.gcContact || "Project Office"} {activeJob.gcEmail ? `• ${activeJob.gcEmail}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {activeJob.gcPhone && (
                  <a
                    href={`tel:${activeJob.gcPhone}`}
                    className="size-9 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 flex items-center justify-center"
                    title="Call GC"
                  >
                    <Phone className="size-4" />
                  </a>
                )}
                {activeJob.gcEmail && (
                  <a
                    href={`mailto:${activeJob.gcEmail}`}
                    className="size-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center"
                    title="Email GC"
                  >
                    <Mail className="size-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Insurance Broker Contact */}
      <div className="rounded-3xl border border-primary/30 bg-primary/5 p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <ShieldCheck className="size-4" />
            <span>{language === "es" ? "Corredor de Seguros" : "Insurance Broker"}</span>
          </div>
          <Badge className="bg-primary text-white text-[9px] font-bold">{language === "es" ? "Corredor Registrado" : "Broker of Record"}</Badge>
        </div>

        <div className="p-3 rounded-2xl bg-card border border-border/70 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-black text-foreground">{brokerDisplay}</p>
            <p className="text-[11px] text-muted-foreground font-mono truncate">{brokerEmail}</p>
          </div>
          <a
            href={`mailto:${brokerEmail}`}
            className="size-9 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center shrink-0"
            title={`Email ${brokerDisplay}`}
          >
            <Mail className="size-4" />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openModule("schedule_meeting")}
            className="h-9 rounded-xl text-[11px] font-bold gap-1.5 cursor-pointer"
          >
            <Calendar className="size-3.5 text-primary" />
            <span>{language === "es" ? "Agendar Reunión" : "Schedule Meeting"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openModule("claim_alert")}
            className="min-h-9 h-auto py-1.5 rounded-xl text-[11px] font-bold gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer whitespace-normal text-center leading-tight"
          >
            <ShieldAlert className="size-3.5 shrink-0" />
            <span>{language === "es" ? "Notificar al Corredor de un Posible Reclamo" : "Notify Broker of a Possible Claim"}</span>
          </Button>
        </div>
      </div>

      {/* Emergency Quick Access */}
      <button
        type="button"
        onClick={() => openModule("emergency_info")}
        className="w-full p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/10 flex items-center justify-between text-xs cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-400">
          <Hospital className="size-4" />
          <span>{language === "es" ? "Ver Información de Emergencia y Hospital" : "View Jobsite Emergency Info & Hospital"}</span>
        </span>
        <span className="text-[11px] font-black text-rose-600">911 →</span>
      </button>
    </div>
  )
}
