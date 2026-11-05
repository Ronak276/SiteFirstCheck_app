import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import {
  ShieldAlert,
  ClipboardCheck,
  MessageSquare,
  FileSpreadsheet,
  FileCheck,
  Truck,
  AlertTriangle,
  Users,
  Award,
  ChevronRight,
  RefreshCw,
  PhoneCall,
  HardHat,
} from "lucide-react"

export function HomeDashboardView() {
  const {
    activeJob,
    openModule,
    submissions,
    pendingCount,
    isOnline,
    language,
  } = useApp()

  // Check if there is an active local draft for daily checklist
  const activeChecklistDraft = React.useMemo(() => {
    return submissions.find(
      (s) => s.syncStatus === "draft" && s.moduleType === "daily_checklist"
    )
  }, [submissions])

  const todayCompletedChecklist = React.useMemo(() => {
    const now = new Date()
    return submissions.find((s) => {
      if (s.moduleType !== "daily_checklist") return false
      if (s.syncStatus === "draft") return false
      if (activeJob?.id && s.jobSiteId && s.jobSiteId !== activeJob.id) return false
      if (!s.createdAt) return false
      const subDate = new Date(s.createdAt)
      if (isNaN(subDate.getTime())) return false
      return (
        subDate.getFullYear() === now.getFullYear() &&
        subDate.getMonth() === now.getMonth() &&
        subDate.getDate() === now.getDate()
      )
    })
  }, [submissions, activeJob?.id])

  return (
    <div className="px-4 py-3.5 space-y-3.5 w-full max-w-full overflow-hidden pb-12">
      {/* 1. SLIM & COMPACT EMERGENCY SOS BAR */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <PhoneCall className="size-4 animate-pulse text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black truncate leading-tight">
              {language === "es" ? "Emergencias de Obra" : "Jobsite Emergency SOS"}
            </div>
            <div className="text-[10px] text-white/90 truncate font-medium mt-0.5">
              {activeJob.emergencyHospital?.name || "Good Samaritan Trauma"} (1.2 mi)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="tel:911"
            className="px-3 py-1.5 rounded-xl bg-white text-rose-700 font-black text-xs shadow-2xs active:scale-95 transition-transform"
          >
            911
          </a>
          <button
            type="button"
            onClick={() => openModule("emergency_info")}
            className="px-2.5 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 text-white text-[11px] font-bold cursor-pointer transition-colors"
          >
            {language === "es" ? "Info" : "Info"}
          </button>
        </div>
      </div>

      {/* 2. CORE TASKS: DAILY CHECKLIST & TOOLBOX TALK */}
      <div className="space-y-2">
        {/* Daily Site Safety Checklist */}
        <div
          onClick={() => openModule("daily_checklist")}
          className="p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-between shadow-2xs active:scale-99 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <ClipboardCheck className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-foreground truncate">
                  {language === "es" ? "Checklist Diario de Seguridad" : "Daily Safety Checklist"}
                </h4>
                {activeChecklistDraft ? (
                  <Badge className="bg-amber-500 text-white font-bold text-[9px] px-1.5 py-0.5">
                    Draft
                  </Badge>
                ) : todayCompletedChecklist ? (
                  todayCompletedChecklist.approvalStatus === "approved" ? (
                    <Badge className="bg-emerald-600 text-white font-bold text-[9px] px-1.5 py-0.5">
                      Approved
                    </Badge>
                  ) : todayCompletedChecklist.approvalStatus === "revision_requested" ? (
                    <Badge className="bg-amber-600 text-white font-bold text-[9px] px-1.5 py-0.5 animate-pulse">
                      Revision Needed
                    </Badge>
                  ) : todayCompletedChecklist.approvalStatus === "rejected" ? (
                    <Badge className="bg-rose-600 text-white font-bold text-[9px] px-1.5 py-0.5">
                      Rejected
                    </Badge>
                  ) : (
                    <Badge className="bg-sky-600 text-white font-bold text-[9px] px-1.5 py-0.5">
                      Submitted
                    </Badge>
                  )
                ) : null}
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {activeChecklistDraft
                  ? (language === "es" ? "Borrador pendiente de reanudar" : "Draft saved • Tap to resume")
                  : todayCompletedChecklist
                  ? (todayCompletedChecklist.approvalNotes
                    ? (language === "es" ? "Comentarios del admin disponibles • Ver" : `Admin Feedback: "${todayCompletedChecklist.approvalNotes.slice(0, 32)}..."`)
                    : (language === "es" ? "Inspección completada • Ver detalles" : "Completed today • Tap to view submission & feedback"))
                  : (language === "es" ? "Inspección diaria de 2 páginas" : "2-page digital site inspection")}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        {/* Weekly Toolbox Safety Talk */}
        <div
          onClick={() => openModule("toolbox_talk")}
          className="p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-between shadow-2xs active:scale-99 group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <MessageSquare className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-foreground truncate">
                  {language === "es" ? "Charla Semanal de Seguridad" : "Weekly Toolbox Safety Talk"}
                </h4>
                <Badge variant="outline" className="text-[9px] font-bold border-sky-500/30 text-sky-700 dark:text-sky-300 px-1.5 py-0.5">
                  26 Topics
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {language === "es" ? "Reunión de 15 min y lista de cuadrilla" : "15-min crew huddle & attendance log"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>
      </div>

      {/* 3. FAST OPERATIONS GRID (CLEAN & COMPACT) */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1">
          {language === "es" ? "Operaciones Rápidas" : "Quick Operations"}
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {/* Customer COI */}
          <button
            type="button"
            onClick={() => openModule("customer_coi")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Solicitar COI" : "Customer COI"}
            </span>
          </button>

          {/* Subcontractor COI */}
          <button
            type="button"
            onClick={() => openModule("subcontractor_coi")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileCheck className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Subcontratistas" : "Subcontractor COI"}
            </span>
          </button>

          {/* Add Equipment */}
          <button
            type="button"
            onClick={() => openModule("add_equipment")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Truck className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Agregar Equipo" : "Add Equipment"}
            </span>
          </button>

          {/* Claim Notice */}
          <button
            type="button"
            onClick={() => openModule("claim_alert")}
            className="p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/10 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-rose-500/20 text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <ShieldAlert className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Aviso de Siniestro" : "Notice of Claim"}
            </span>
          </button>

          {/* Pre-Task Plan (JHA) */}
          <button
            type="button"
            onClick={() => openModule("jha")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <HardHat className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Plan JHA / AST" : "Pre-Task Plan"}
            </span>
          </button>

          {/* Near-Miss Report */}
          <button
            type="button"
            onClick={() => openModule("near_miss")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <AlertTriangle className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Casi Accidente" : "Near-Miss"}
            </span>
          </button>

          {/* Worker Certifications */}
          <button
            type="button"
            onClick={() => openModule("certifications")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Award className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Certificaciones" : "Certifications"}
            </span>
          </button>

          {/* Crew Referral */}
          <button
            type="button"
            onClick={() => openModule("referral")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Recomendar Empresa" : "Crew Referral"}
            </span>
          </button>
        </div>
      </div>

      {/* 4. CLEAN SYNC QUEUE BAR */}
      <div
        onClick={() => openModule("sync")}
        className="p-3 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-between text-xs cursor-pointer hover:bg-muted/70 transition-colors shadow-2xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <RefreshCw className="size-3.5 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">
            {pendingCount > 0 ? `${pendingCount} items waiting to sync` : (isOnline ? "All records synced" : "Offline mode")}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-bold text-primary shrink-0">
          <span>{language === "es" ? "Ver Cola" : "Sync Queue"}</span>
          <ChevronRight className="size-3" />
        </div>
      </div>
    </div>
  )
}
