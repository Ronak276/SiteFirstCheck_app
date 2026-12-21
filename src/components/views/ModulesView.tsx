import { supervisorModules } from "@/supervisorAccess"
import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import {
  Users,
  ClipboardCheck,
  MessageSquare,
  FileSpreadsheet,
  FileCheck,
  Truck,
  AlertTriangle,
  Award,
  ShieldAlert,
  PhoneCall,
  Calendar,
  HelpCircle,
  Activity,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Search,
  X,
  Video,
} from "lucide-react"

interface ModuleItem {
  id: string
  nameEn: string
  nameEs: string
  descEn: string
  descEs: string
  badge?: string
  icon: any
  iconBg: string
  iconColor: string
}

export function ModulesView() {
  const { openModule, language, activeJob, role } = useApp()
  const isEs = language === "es"
  const [search, setSearch] = React.useState("")

  const categories: { titleEn: string; titleEs: string; modules: ModuleItem[] }[] = [
    {
      titleEn: "Field Safety & Daily Compliance",
      titleEs: "Seguridad en Obra y Cumplimiento",
      modules: [
        {
          id: "daily_checklist",
          nameEn: "Daily Safety Checklist",
          nameEs: "Checklist Diario de Seguridad",
          descEn: "2-page digital OSHA inspection with signatures & deficiency photos",
          descEs: "Inspección digital de 2 páginas con firmas y fotos",
          badge: isEs ? "Requerido" : "Required",
          icon: ClipboardCheck,
          iconBg: "bg-primary/10",
          iconColor: "text-primary",
        },
        {
          id: "toolbox_talk",
          nameEn: "Weekly Toolbox Safety Talk",
          nameEs: "Charla Semanal de Seguridad",
          descEn: "26 Trade topics with crew sign-in & touchless QR signatures",
          descEs: "26 temas de oficio con firmas digitales y código QR",
          badge: isEs ? "26 Temas" : "26 Topics",
          icon: MessageSquare,
          iconBg: "bg-sky-500/10",
          iconColor: "text-sky-600",
        },
        {
          id: "jha",
          nameEn: "Job Hazard Analysis (JHA)",
          nameEs: "Análisis de Riesgos (JHA)",
          descEn: "Pre-task planning, hazard controls, and crew signatures",
          descEs: "Planificación previa y controles de riesgos",
          badge: isEs ? "Pre-Tarea" : "Pre-Task",
          icon: ShieldCheck,
          iconBg: "bg-emerald-500/10",
          iconColor: "text-emerald-600",
        },
        {
          id: "emergency_info",
          nameEn: "Emergency Action Plan & Hospital Route",
          nameEs: "Plan de Emergencia y Hospital",
          descEn: "Level-1 trauma routing, 911 dispatch, and muster stations",
          descEs: "Rutas a centros de trauma nivel 1 y puntos de reunión",
          badge: "911 SOS",
          icon: PhoneCall,
          iconBg: "bg-rose-500/10",
          iconColor: "text-rose-600",
        },
      ],
    },
    {
      titleEn: "Incidents, Claims & Risk Remediations",
      titleEs: "Incidentes y Control de Riesgos",
      modules: [
        {
          id: "near_miss",
          nameEn: "Near-Miss Incident Report",
          nameEs: "Reporte de Casi Accidente",
          descEn: "Hazard observations, photo logging, and corrective actions",
          descEs: "Registro de riesgos observados y medidas correctivas",
          icon: AlertTriangle,
          iconBg: "bg-amber-500/10",
          iconColor: "text-amber-600",
        },
        {
          id: "claim_alert",
          nameEn: "Notify Broker of a Possible Claim",
          nameEs: "Notificar al Corredor de un Posible Reclamo",
          descEn: "Instant first report of injury with broker notification",
          descEs: "Notificación inmediata de lesiones al corredor",
          badge: isEs ? "Urgente" : "Urgent",
          icon: ShieldAlert,
          iconBg: "bg-rose-500/15",
          iconColor: "text-rose-700",
        },
        {
          id: "loss_control",
          nameEn: "Loss Control Remediation",
          nameEs: "Remediación de Control de Pérdidas",
          descEn: "Insurance broker remediation responses and risk audits",
          descEs: "Respuestas y auditorías de control de pérdidas",
          icon: Activity,
          iconBg: "bg-purple-500/10",
          iconColor: "text-purple-600",
        },
      ],
    },
    {
      titleEn: "Workforce & Heavy Equipment",
      titleEs: "Personal y Maquinaria Pesada",
      modules: [
        {
          id: role === "superintendent" ? "worker_attendance" : "worker_attendance_calendar",
          nameEn: "Worker Attendance & Daily Punch",
          nameEs: "Asistencia y Fichaje de Personal",
          descEn: "Daily digital crew punch log, calendar and worker hours",
          descEs: "Registro de asistencia y horas de cuadrilla",
          badge: isEs ? "Registro Diario" : "Daily Log",
          icon: Calendar,
          iconBg: "bg-indigo-500/10",
          iconColor: "text-indigo-600",
        },
        {
          id: "certifications",
          nameEn: "Worker Badges & Certifications",
          nameEs: "Certificaciones y Credenciales",
          descEn: "OSHA 10/30, CPR, rigging cards, and credential verification",
          descEs: "Tarjetas OSHA, RCP y verificación de credenciales",
          icon: Award,
          iconBg: "bg-blue-500/10",
          iconColor: "text-blue-600",
        },
        {
          id: "add_equipment",
          nameEn: "Equipment Fleet Roster",
          nameEs: "Registro de Maquinaria",
          descEn: "Heavy machinery registry, boom lifts, telehandlers & insurance",
          descEs: "Registro de maquinaria pesada y cobertura de seguro",
          icon: Truck,
          iconBg: "bg-amber-500/10",
          iconColor: "text-amber-600",
        },
        {
          id: "equipment_inspection",
          nameEn: "Equipment Pre-Shift Inspection",
          nameEs: "Inspección Previa de Equipo",
          descEn: "Daily pre-operation machinery walkaround and maintenance check",
          descEs: "Revisión diaria pre-operacional de maquinaria",
          icon: ClipboardCheck,
          iconBg: "bg-teal-500/10",
          iconColor: "text-teal-600",
        },
      ],
    },
    {
      titleEn: "Insurance, COI & Field Services",
      titleEs: "Seguros, Pólizas COI y Servicios",
      modules: [
        {
          id: "customer_coi",
          nameEn: "Customer Certificate Request (COI)",
          nameEs: "Solicitud de Certificado COI",
          descEn: "Request proof of insurance for general contractors and owners",
          descEs: "Solicitar certificado de póliza para el contratista",
          badge: isEs ? "Envío Rápido" : "Fast Dispatch",
          icon: FileSpreadsheet,
          iconBg: "bg-primary/10",
          iconColor: "text-primary",
        },
        {
          id: "subcontractor_coi",
          nameEn: "Subcontractor COI Compliance",
          nameEs: "Cumplimiento COI Subcontratistas",
          descEn: "Audit sub-tier insurance limits, waivers & endorsements",
          descEs: "Verificar pólizas y endosos de subcontratistas",
          icon: FileCheck,
          iconBg: "bg-emerald-500/10",
          iconColor: "text-emerald-600",
        },
        {
          id: "schedule_meeting",
          nameEn: "Schedule Agency Meeting",
          nameEs: "Agendar Reunión (Google Meet)",
          descEn: "Book a 1-on-1 broker consultation with automatic Google Meet link",
          descEs: "Agenda una sesión 1-a-1 con enlace automático de Google Meet",
          badge: "Google Meet",
          icon: Video,
          iconBg: "bg-sky-500/10",
          iconColor: "text-sky-600",
        },
        {
          id: "faq_knowledge",
          nameEn: "Knowledge Base & OSHA Library",
          nameEs: "Biblioteca OSHA y Preguntas",
          descEn: "Quick regulatory answers, safety guides & hotline contacts",
          descEs: "Respuestas normativas rápidas y guías de seguridad",
          icon: HelpCircle,
          iconBg: "bg-sky-500/10",
          iconColor: "text-sky-600",
        },
      ],
    },
  ]

  if (role === "boss") {
    categories.unshift({
      titleEn: "Jobsite & Clinic Setup",
      titleEs: "Obras y Clínica",
      modules: [
        {
          id: "my_jobsites",
          nameEn: "My Jobsites",
          nameEs: "Mis obras",
          descEn: "Manage active jobsites & designate occupational clinics",
          descEs: "Administrar obras y designar clínicas ocupacionales",
          icon: Activity,
          iconBg: "bg-primary/10",
          iconColor: "text-primary",
        },
      ],
    })
  }

  if (role === "superintendent") {
    categories.unshift({
      titleEn: "My site", titleEs: "Mi obra",
      modules: [
        {id:"my_jobsites", nameEn:"My Jobsites", nameEs:"Mis obras", descEn:"Switch assigned sites", descEs:"Cambiar de obra", icon:Activity, iconBg:"bg-primary/10", iconColor:"text-primary"},
        {id:"my_crew", nameEn:"My Crew", nameEs:"Mi cuadrilla", descEn:"Select today's crew", descEs:"Seleccionar la cuadrilla", icon:Users, iconBg:"bg-primary/10", iconColor:"text-primary"},
        {id:"jobsite_setup", nameEn:"Jobsite Setup", nameEs:"Configuración de obra", descEn:"Check safety setup", descEs:"Revisar seguridad", icon:ClipboardCheck, iconBg:"bg-primary/10", iconColor:"text-primary"},
        {id:"company_contacts", nameEn:"Site Contacts", nameEs:"Contactos de obra", descEn:"View assigned contacts", descEs:"Consultar contactos", icon:PhoneCall, iconBg:"bg-primary/10", iconColor:"text-primary"}
      ]
    })
  }
  const filteredCategories = categories
    .map((cat) => ({
      ...cat,
      modules: cat.modules.filter((mod) => {
        if (role === "superintendent" && !supervisorModules.some(([id]) => id === mod.id.replaceAll("_", "-"))) return false
        const query = search.toLowerCase()
        return (
          mod.nameEn.toLowerCase().includes(query) ||
          mod.nameEs.toLowerCase().includes(query) ||
          mod.descEn.toLowerCase().includes(query)
        )
      }),
    }))
    .filter((cat) => cat.modules.length > 0)

  return (
    <div className="px-4 py-3.5 space-y-4 w-full max-w-full overflow-hidden pb-12 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex items-center justify-between pb-1 border-b border-border/60">
        <div>
          <h2 className="text-sm font-black text-foreground">
            {language === "es" ? "Centro de Módulos" : "Safety Modules Hub"}
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {language === "es"
              ? "Accede a las 14 herramientas y formularios de seguridad"
              : "All 14 field safety compliance modules and services"}
          </p>
        </div>
        <Badge variant="outline" className="text-[10px] font-mono border-primary/30 text-primary bg-primary/5 font-bold">
          {isEs ? "14 Módulos" : "14 Modules"}
        </Badge>
      </div>

      {/* Search Filter */}
      <div className="relative">
        <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={language === "es" ? "Buscar módulo o herramienta..." : "Search safety modules & tools..."}
          className={`w-full h-9 pl-9 ${search ? "pr-10" : "pr-3"} rounded-xl border border-border/80 bg-background text-xs placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary`}
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Categories Grid */}
      <div className="space-y-4">
        {filteredCategories.map((cat, catIdx) => (
          <div key={catIdx} className="space-y-2">
            <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground px-1">
              {language === "es" ? cat.titleEs : cat.titleEn}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {cat.modules.map((mod) => {
                const Icon = mod.icon
                const name = language === "es" ? mod.nameEs : mod.nameEn
                const desc = language === "es" ? mod.descEs : mod.descEn

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => openModule(mod.id)}
                    className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 hover:border-primary/40 text-left transition-all cursor-pointer flex items-center justify-between gap-3 shadow-2xs group active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`size-10 rounded-xl ${mod.iconBg} ${mod.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                      >
                        <Icon className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                            {name}
                          </h4>
                          {mod.badge && (
                            <Badge
                              variant="secondary"
                              className="text-[9px] px-1 py-0 h-4 font-bold shrink-0 bg-primary/10 text-primary border-0"
                            >
                              {mod.badge}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                          {desc}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

