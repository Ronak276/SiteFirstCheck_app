import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Building2,
  Users,
  Camera,
  Calendar,
  Gift,
  PhoneCall,
  ChevronRight,
  Shield,
  PlusCircle,
  Clock,
  Sparkles,
  CheckCircle2,
  Share2,
  Award,
  Truck,
  Wrench,
  ShieldCheck,
  HelpCircle,
} from "lucide-react"

export function OperationsView() {
  const { openModule, language, t } = useApp()
  const isEs = language === "es"
  const [copiedCode, setCopiedCode] = React.useState(false)

  const handleCopyReferral = () => {
    navigator.clipboard?.writeText("DAVE-CREW4")
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-0.5">
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            {isEs ? "Operaciones de Campo y Cumplimiento" : "Field Operations & Compliance"}
          </h2>
          <p className="text-xs text-foreground font-bold mt-0.5">
            {isEs ? "Conectores de seguros, auditorías y herramientas de cuadrilla" : "Operational insurance connectors, audits & crew tools"}
          </p>
        </div>
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2 py-0.5">
          {isEs ? "8 Módulos Activos" : "8 Modules Online"}
        </Badge>
      </div>

      {/* Module: FAQ & Knowledge Base */}
      <div 
        onClick={() => openModule("faq_knowledge")}
        className="rounded-3xl border border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all p-4 shadow-xs space-y-3 cursor-pointer active:scale-98"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold shadow-xs">
              <HelpCircle className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">
                  {language === "es" ? "Preguntas Frecuentes y Guía de Campo" : "FAQ & Field Guidance"}
                </h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {language === "es"
                  ? "Consulta preguntas frecuentes y procedimientos según tu rol de usuario."
                  : "View official safety procedures, mobile app tips, and rules tailored to your role."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 shrink-0 font-bold bg-background px-2 py-0.5">
            {isEs ? "Base de Conocimiento" : "Knowledge Base"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-primary/20">
          <span className="text-[11px] font-medium text-muted-foreground">
            {language === "es" ? "Sincronizado con Supabase" : "Live from Supabase"}
          </span>
          <Button
            size="sm"
            className="h-8 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl px-3 cursor-pointer"
          >
            <span>{language === "es" ? "Ver Preguntas" : "Open FAQs"}</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Module: Daily Worker Attendance & Monthly Calendar */}
      <div className="rounded-3xl border border-sky-500/30 bg-sky-500/5 p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600">
              <Calendar className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Asistencia Diaria y Lista Mensual" : "Daily Attendance & Monthly Roster"}</h4>
                <Badge className="bg-sky-600 text-white text-[9px] px-1.5 py-0.2">{isEs ? "Activo" : "Active"}</Badge>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Fichaje diario de cuadrilla, calendario de 30 días e historial por trabajador."
                  : "Daily crew punch-in, 30-day attendance reliability calendar, and individual worker history."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-sky-500/20">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
            <Users className="size-3.5" />
            <span>{isEs ? "Registro Capataz y Calendario" : "Foreman Punch & Boss Calendar"}</span>
          </div>
          <Button
            size="sm"
            onClick={() => openModule('worker_attendance')}
            className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold gap-1.5 rounded-xl shadow-xs h-9 px-3 cursor-pointer"
          >
            <span>{isEs ? "Abrir Asistencia" : "Open Attendance"}</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Module: Worker Certifications & OSHA Compliance */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Award className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Certificaciones y Cumplimiento" : "Worker Certifications & Compliance"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Control de licencias OSHA 10/30, aparejo, montacargas y alertas de vencimiento a 30 días."
                  : "Track active crew OSHA 10/30, Rigging, Forklift operator licenses and 30-day expiration alerts."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 shrink-0 font-bold bg-primary/5 px-1.5 py-0.5">
            {isEs ? "12 Certs Activas" : "12 Active Certs"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            {isEs ? "1 Vence en 30 Días" : "1 Expiring in 30 Days"}
          </span>

          <Button
            size="sm"
            onClick={() => openModule("certifications")}
            className="bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold gap-1.5 rounded-xl shadow-none h-9 px-3"
          >
            <span>{isEs ? "Ver Certificaciones" : "View Certifications"}</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Module: Heavy Equipment Pre-Op Inspection */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700">
              <Truck className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Inspección Pre-Operacional de Equipo" : "Equipment Pre-Op Inspection"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Lista de verificación OSHA obligatoria antes del turno para minicargadores, bombas y montacargas."
                  : "Mandatory OSHA pre-shift walkaround checklist for skid steers, boom pumps, and forklifts."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-emerald-700 border-emerald-500/30 shrink-0 font-bold bg-emerald-500/5 px-1.5 py-0.5">
            {isEs ? "Aprobado Pre-Turno" : "Pre-Shift Pass"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-xs text-muted-foreground font-medium">
            {isEs ? "3 Unidades en Obra" : "3 Fleet Units on Deck"}
          </span>

          <Button
            size="sm"
            onClick={() => openModule("equipment_inspection")}
            className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold gap-1.5 rounded-xl shadow-none h-9 px-3"
          >
            <Wrench className="size-3.5" />
            <span>{isEs ? "Iniciar Inspección" : "Start Inspection"}</span>
          </Button>
        </div>
      </div>

      {/* Module 1: Incoming Subcontractor COI */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
              <Shield className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "COI de Subcontratistas Entrantes" : "Incoming Subcontractor COI"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Auditar límites de cobertura de subcontratistas antes del acceso a la obra."
                  : "Audit lower-tier subs (rebar tier, pump company) insurance coverage limits before deck access."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-indigo-700 border-indigo-500/30 shrink-0 font-bold bg-indigo-500/5 px-1.5 py-0.5">
            {isEs ? "3 Subcontratistas" : "3 Subs on-Site"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          {/* Sub Avatar Stack */}
          <div className="flex -space-x-2">
            <span className="flex size-7.5 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-white border-2 border-background shadow-xs">
              AP
            </span>
            <span className="flex size-7.5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white border-2 border-background shadow-xs">
              TC
            </span>
            <span className="flex size-7.5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white border-2 border-background shadow-xs">
              PS
            </span>
          </div>

          <Button
            size="sm"
            onClick={() => openModule("subcontractor_coi")}
            className="bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 text-xs font-bold gap-1.5 rounded-xl shadow-none h-9 px-3"
          >
            <span>{isEs ? "Verificar COI" : "Verify Sub COI"}</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Module 2: Add New Equipment */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
              <PlusCircle className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Agregar Nuevo Equipo" : "Add New Equipment"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Escaneo rápido de VIN o serie con cámara para agregar maquinaria a la póliza."
                  : "Quick VIN or Serial OCR camera scan to bind excavators, power buggies, or rented pumps to inland marine policy."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-amber-700 border-amber-500/30 shrink-0 font-bold bg-amber-500/5 px-1.5 py-0.5">
            {isEs ? "Registro Rápido" : "Instant Add"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            {isEs ? "VIN OCR: Habilitado" : "VIN OCR: Enabled"}
          </span>

          <Button
            size="sm"
            onClick={() => openModule("add_equipment")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1.5 rounded-xl shadow-xs h-9 px-3.5"
          >
            <Camera className="size-3.5" />
            <span>{isEs ? "Iniciar Escaneo" : "Launch Scan"}</span>
          </Button>
        </div>
      </div>

      {/* Module 3: Loss Control Visit Request */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700">
              <Shield className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Solicitar Visita de Control de Pérdidas" : "Loss Control Visit Request"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Agendar auditoría en sitio con ingeniero de riesgos certificado para maniobras y colados."
                  : "Book certified carrier risk engineer on-site audit for upcoming high-angle pour and crane pick safety plan."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-teal-700 border-teal-500/30 shrink-0 font-bold bg-teal-500/5 px-1.5 py-0.5">
            {isEs ? "Auditoría" : "Audit Tier"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-xs text-muted-foreground font-medium">
            {isEs ? "Próxima: Nov 14, 09:00 AM" : "Next: Nov 14, 09:00 AM"}
          </span>

          <Button
            size="sm"
            onClick={() => openModule("loss_control")}
            className="bg-teal-500/15 hover:bg-teal-500/25 text-teal-700 text-xs font-bold gap-1.5 rounded-xl shadow-none h-9 px-3"
          >
            <Calendar className="size-3.5" />
            <span>{isEs ? "Agendar Visita" : "Book Visit"}</span>
          </Button>
        </div>
      </div>

      {/* Module 4: Schedule General Meeting */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-700">
              <Calendar className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">{isEs ? "Agendar Reunión General" : "Schedule General Meeting"}</h4>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Enviar avances de obra, revisiones o resúmenes de seguridad al contratista general."
                  : "Submit synchronized site progress, rebar clash reviews, or safety debriefs directly to general contractor."}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9.5px] text-sky-700 border-sky-500/30 shrink-0 font-bold bg-sky-500/5 px-1.5 py-0.5">
            Trailer #200
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <span className="text-xs text-muted-foreground font-medium truncate max-w-[170px]">
            {isEs ? "Contratista: Turner" : "Lead GC: Turner"}
          </span>

          <Button
            size="sm"
            onClick={() => openModule("schedule_meeting")}
            className="bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 text-xs font-bold gap-1.5 rounded-xl shadow-none h-9 px-3"
          >
            <Clock className="size-3.5" />
            <span>{isEs ? "Solicitar Horario" : "Request Time"}</span>
          </Button>
        </div>
      </div>

      {/* Module 5: Crew Referral Program */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
              <Gift className="size-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground">{isEs ? "Referir una Empresa" : "Refer a Company"}</h4>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {isEs
                  ? "Refiere a una empresa constructora o contratista. ¡Nuestro equipo dará seguimiento y enviará una caja de 12 camisetas High-Vis para tu cuadrilla!"
                  : "Refer a prospective construction company or trade contractor. Our team will follow up on the lead and deliver a 12-pack custom High-Vis T-Shirt reward box directly to your crew!"}
              </p>
            </div>
          </div>
          <Badge className="bg-amber-600 text-white font-bold text-[9.5px] shrink-0 px-2 py-0.5">
            {isEs ? "Caja de Camisetas" : "Crew T-Shirt Box"}
          </Badge>
        </div>

        <Button
          onClick={() => openModule("referral")}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 h-11 rounded-2xl shadow-xs active:scale-98 transition-transform"
        >
          <Share2 className="size-4" />
          {isEs ? "REFERIR EMPRESA Y RECLAMAR CAMISETAS" : "REFER A COMPANY & CLAIM T-SHIRTS"}
        </Button>

        <div
          onClick={handleCopyReferral}
          className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs cursor-pointer hover:bg-muted/70 transition-colors"
        >
          <div className="flex items-center gap-2 text-muted-foreground min-w-0">
            <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
            <span className="truncate text-[11px] font-medium">
              {isEs ? "Referencias de Empresa: 3 Enviadas" : "Company Referrals: 3 Submitted"}
            </span>
          </div>
          <span className="font-mono font-bold text-primary shrink-0 ml-2">
            {copiedCode ? (isEs ? "¡COPIADO!" : "COPIED!") : (isEs ? "Código: DAVE-CREW4" : "Code: DAVE-CREW4")}
          </span>
        </div>
      </div>

      {/* Module 6: 24/7 Safety & Claim Hotline */}
      <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-rose-700">
          <PhoneCall className="size-4.5 text-rose-600 animate-pulse" />
          <h4 className="text-xs font-bold leading-tight">{isEs ? "Línea 24/7 de Seguridad y Reclamos" : "24/7 Safety & Claim Hotline"}</h4>
          <span className="size-2 rounded-full bg-rose-600 ml-auto animate-ping" />
        </div>
        <p className="text-xs text-muted-foreground leading-tight">
          {isEs ? "Registro telefónico inmediato de reclamos y escalación de emergencias." : "Instant telephonic claim registration & emergency escalation."}
        </p>

        <a
          href="tel:18005557475"
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-mono font-bold text-sm tracking-wider shadow-md transition-transform active:scale-98"
        >
          <PhoneCall className="size-4 text-white" />
          1-800-555-RISK
        </a>
      </div>
    </div>
  )
}

