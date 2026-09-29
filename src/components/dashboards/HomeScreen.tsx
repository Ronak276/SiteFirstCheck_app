import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import {
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  AlertTriangle,
  Flame,
  Truck,
  FileSpreadsheet,
  Users,
  Shield,
  Calendar,
  Gift,
  Award,
  PhoneCall,
  ChevronRight,
  PlusCircle,
  MapPin,
  Sparkles,
} from "lucide-react"

export function HomeScreen() {
  const {
    openModule,
    activeJob,
    activeCrewIds,
    t,
    language,
  } = useApp()

  const [searchParams] = useSearchParams()
  const currentTab = searchParams.get("tab") || "today"

  const todayRef = React.useRef<HTMLDivElement | null>(null)
  const reportRef = React.useRef<HTMLDivElement | null>(null)
  const requestRef = React.useRef<HTMLDivElement | null>(null)
  const companyRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (currentTab === "report" && reportRef.current) {
      reportRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    } else if (currentTab === "request" && requestRef.current) {
      requestRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    } else if (currentTab === "company" && companyRef.current) {
      companyRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    } else if (currentTab === "today" && todayRef.current) {
      todayRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [currentTab])

  const attendingCount = activeCrewIds.length

  return (
    <div className="p-3.5 space-y-5 animate-in fade-in duration-200 w-full max-w-full overflow-hidden">
      {/* Hero Action Card: Quick Daily Checklist & Toolbox Launch */}
      <div ref={todayRef} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/95 to-amber-600 p-3.5 text-primary-foreground shadow-lg w-full">
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Badge className="bg-white/20 hover:bg-white/30 text-white border-0 text-[10px] font-bold backdrop-blur-xs px-2 py-0.5 shrink-0">
              TODAY'S FIELD COMPLIANCE
            </Badge>
            <span className="text-[10px] font-mono text-white/90 shrink-0">
              {new Date().toLocaleDateString(language === "es" ? "es-ES" : "en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>

          <div>
            <h2 className="text-base sm:text-lg font-black tracking-tight leading-tight">
              {language === "es"
                ? "Seguridad de Hoy en la Obra"
                : "Today's Job Safety & Compliance"}
            </h2>
            <p className="text-[11px] text-white/85 mt-1 flex items-center gap-1 font-medium truncate">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{activeJob.name}</span>
            </p>
          </div>

          {/* Quick Dual Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1 w-full">
            <button
              type="button"
              onClick={() => openModule("daily_checklist")}
              className="flex items-center justify-between p-2.5 rounded-2xl bg-white text-slate-900 shadow-md font-bold text-xs hover:bg-slate-50 active:scale-98 transition-all min-w-0"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 rounded-lg bg-primary/10 text-primary shrink-0">
                  <ClipboardCheck className="size-3.5" />
                </div>
                <span className="text-left leading-tight text-[11px] truncate">Daily Safety</span>
              </div>
              <ChevronRight className="size-3.5 text-slate-400 shrink-0 ml-0.5" />
            </button>

            <button
              type="button"
              onClick={() => openModule("toolbox_talk")}
              className="flex items-center justify-between p-2.5 rounded-2xl bg-white text-slate-900 shadow-md font-bold text-xs hover:bg-slate-50 active:scale-98 transition-all min-w-0"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="p-1 rounded-lg bg-amber-500/15 text-amber-600 shrink-0">
                  <BookOpen className="size-3.5" />
                </div>
                <span className="text-left leading-tight text-[11px] truncate">Toolbox Talk</span>
              </div>
              <ChevronRight className="size-3.5 text-slate-400 shrink-0 ml-0.5" />
            </button>
          </div>
        </div>

        {/* Decorative subtle background elements */}
        <div className="absolute -right-8 -bottom-8 size-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
      </div>

      {/* Group 1: TODAY */}
      <section className="space-y-2.5 w-full">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            {t.groupToday}
          </span>
          <Badge variant="outline" className="text-[10px] font-semibold shrink-0">
            {attendingCount} Crew Present
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-2 w-full">
          {/* Toolbox Talks */}
          <div
            onClick={() => openModule("toolbox_talk")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <BookOpen className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {t.modToolbox}
                  </h4>
                  <Badge variant="outline" className="text-[9px] h-4 text-amber-600 border-amber-500/30 shrink-0">
                    26 Topics
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modToolboxSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* Daily Job Safety Checklist */}
          <div
            onClick={() => openModule("daily_checklist")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ClipboardCheck className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {t.modChecklist}
                  </h4>
                  <Badge variant="outline" className="text-[9px] h-4 text-emerald-600 border-emerald-500/30 shrink-0">
                    2-Page
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modChecklistSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* JHA / Pre-Task Plan */}
          <div
            onClick={() => openModule("jha")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FileCheck2 className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                  {t.modJHA}
                </h4>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modJHASub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>
        </div>
      </section>

      {/* Group 2: REPORT */}
      <section ref={reportRef} className="space-y-2.5 w-full">
        <span className="text-xs font-black uppercase tracking-wider text-muted-foreground px-1">
          {t.groupReport}
        </span>

        <div className="grid grid-cols-1 gap-2 w-full">
          {/* Near Miss */}
          <div
            onClick={() => openModule("near_miss")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <AlertTriangle className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {t.modHazard}
                  </h4>
                  <Badge variant="outline" className="text-[9px] h-4 border-orange-500/30 text-orange-600 shrink-0">
                    AI Vision
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modHazardSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* Notice of Claim */}
          <div
            onClick={() => openModule("claim_alert")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:border-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
                <Flame className="size-4.5 animate-pulse" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 truncate">
                    {t.modClaim}
                  </h4>
                  <Badge variant="destructive" className="text-[9px] h-4 shrink-0">
                    High Priority
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modClaimSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-rose-600 transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* Equipment Inspection */}
          <div
            onClick={() => openModule("equipment_inspection")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Truck className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                  {t.modVehicleInspect}
                </h4>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modVehicleInspectSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>
        </div>
      </section>

      {/* Group 3: REQUEST */}
      <section ref={requestRef} className="space-y-2.5 w-full">
        <span className="text-xs font-black uppercase tracking-wider text-muted-foreground px-1">
          {t.groupRequest}
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
          {/* Customer COI */}
          <div
            onClick={() => openModule("customer_coi")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileSpreadsheet className="size-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                  {t.modCustomerCOI}
                </h4>
                <p className="text-[10px] text-muted-foreground truncate">{t.modCustomerCOISub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0 ml-1" />
          </div>

          {/* Subcontractor COI */}
          <div
            onClick={() => openModule("subcontractor_coi")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Users className="size-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                  {t.modSubCOI}
                </h4>
                <p className="text-[10px] text-muted-foreground truncate">{t.modSubCOISub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0 ml-1" />
          </div>

          {/* Add Equipment */}
          <div
            onClick={() => openModule("add_equipment")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <PlusCircle className="size-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                  {t.modAddEquipment}
                </h4>
                <p className="text-[10px] text-muted-foreground truncate">{t.modAddEquipmentSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0 ml-1" />
          </div>

          {/* Loss Control */}
          <div
            onClick={() => openModule("loss_control")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Shield className="size-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                  {t.modLossControl}
                </h4>
                <p className="text-[10px] text-muted-foreground truncate">{t.modLossControlSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0 ml-1" />
          </div>

          {/* Schedule Meeting */}
          <div
            onClick={() => openModule("schedule_meeting")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Calendar className="size-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                  {t.modScheduleMeeting}
                </h4>
                <p className="text-[10px] text-muted-foreground truncate">{t.modScheduleMeetingSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0 ml-1" />
          </div>
        </div>
      </section>

      {/* Group 4: MY COMPANY */}
      <section ref={companyRef} className="space-y-2.5 w-full">
        <span className="text-xs font-black uppercase tracking-wider text-muted-foreground px-1">
          {t.groupCompany}
        </span>

        <div className="grid grid-cols-1 gap-2 w-full">
          {/* Worker Certifications */}
          <div
            onClick={() => openModule("certifications")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:bg-muted/20 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                <Award className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary truncate">
                    {t.modCertifications}
                  </h4>
                  <Badge variant="warning" className="text-[9px] h-4 shrink-0">
                    2 Expiring Soon
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modCertificationsSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* Jobsite Emergency Information */}
          <div
            onClick={() => openModule("emergency_info")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:border-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white">
                <PhoneCall className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 truncate">
                  {t.modEmergency}
                </h4>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modEmergencySub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-rose-600 transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>

          {/* Crew Referral */}
          <div
            onClick={() => openModule("referral")}
            className="group flex items-center justify-between p-3 rounded-2xl border border-amber-500/30 bg-card hover:border-amber-500 hover:bg-amber-500/5 transition-all cursor-pointer shadow-2xs active:scale-99 min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Gift className="size-4.5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs font-bold text-foreground group-hover:text-primary truncate">
                    {t.modReferral}
                  </h4>
                  <Badge variant="warning" className="text-[9px] h-4 shrink-0">
                    Earn 12 Shirts
                  </Badge>
                </div>
                <p className="text-[10.5px] text-muted-foreground truncate">{t.modReferralSub}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0 ml-1" />
          </div>
        </div>
      </section>
    </div>
  )
}
