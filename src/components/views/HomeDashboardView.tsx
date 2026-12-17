import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { useAppDispatch, useAppSelector } from "@/store"
import { setTradeAssignmentsState } from "@/store/checklistSlice"
import {
  V4_OPERATION_TRIGGER_OPTIONS,
  filterDailyChecklistItemsForToday,
  normalizeTradeToV4,
  parseAssignedTrades,
} from "@/data/checklistV4Constants"
import { checklistV4Service } from "@/services/checklistV4Service"
import {
  getSubCoiExpiryStatus,
  hasCurrentCoiOnFile,
  isSubOnSiteForJob,
} from "@/lib/subcontractorCoiUtils"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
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
  Calendar,
  Shield,
  Building2,
  Contact,
  MapPin,
  Car,
  UserX,
  Building,
  CheckCircle2,
  Play,
  RotateCw,
  HardHat,
  SlidersHorizontal,
} from "lucide-react"

type TaskStatus = "Start" | "Resume" | "Complete"

const TOOLBOX_TALK_WEEKDAYS = [
  { value: "Monday", labelEn: "Monday", labelEs: "Lunes" },
  { value: "Tuesday", labelEn: "Tuesday", labelEs: "Martes" },
  { value: "Wednesday", labelEn: "Wednesday", labelEs: "Miércoles" },
  { value: "Thursday", labelEn: "Thursday", labelEs: "Jueves" },
  { value: "Friday", labelEn: "Friday", labelEs: "Viernes" },
  { value: "Saturday", labelEn: "Saturday", labelEs: "Sábado" },
  { value: "Sunday", labelEn: "Sunday", labelEs: "Domingo" },
] as const

type ToolboxTalkWeekday = (typeof TOOLBOX_TALK_WEEKDAYS)[number]["value"]

const isToolboxTalkWeekday = (value: string | null): value is ToolboxTalkWeekday =>
  TOOLBOX_TALK_WEEKDAYS.some((day) => day.value === value)

const getCurrentWeekday = (): ToolboxTalkWeekday => {
  const currentDay = new Date().toLocaleDateString("en-US", { weekday: "long" })
  return isToolboxTalkWeekday(currentDay) ? currentDay : "Monday"
}

export function HomeDashboardView() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { allSiteTemplates, tradeAssignments, setupStates, isV4Site } =
    useAppSelector((state) => state.checklist)
  const {
    activeJob,
    openModule,
    submissions,
    pendingCount: totalPending,
    foremanEmail,
    isOnline,
    language,
    role,
    brokerDisplay,
    toolboxPreferredDay,
    setToolboxPreferredDay,
    showToast,
  } = useApp()

  const supervisor = role === "superintendent"
  const pendingCount = supervisor
    ? submissions.filter(s => s.foremanEmail === foremanEmail && s.syncStatus !== "synced").length
    : totalPending
  const [isIncidentSheetOpen, setIsIncidentSheetOpen] = React.useState(false)
  const [showOpsPicker, setShowOpsPicker] = React.useState(false)
  const [togglingTrade, setTogglingTrade] = React.useState<string | null>(null)
  const { urgentSubCoiCount, foremanSiteCoiStats } = React.useMemo(() => {
    const raw = submissions.filter((s) => s.moduleType === "subcontractor_coi")
    const seen = new Map<string, (typeof raw)[number]>()
    raw.forEach((rec) => {
      const key = String(rec.data?.subcontractorName || rec.title || rec.id)
        .trim()
        .toLowerCase()
      if (!seen.has(key)) seen.set(key, rec)
    })

    let urgent = 0
    let onSiteCount = 0
    let missingCoiCount = 0

    seen.forEach((rec) => {
      const info = getSubCoiExpiryStatus(
        rec.data?.policyExpDate,
        rec.data?.complianceStatus,
        rec.data?.documentUrl
      )
      if (role === "boss" && (info.state === "expired" || info.state === "expiring_soon")) {
        urgent += 1
      }
      if (role === "foreman" && isSubOnSiteForJob(rec.data, activeJob?.id)) {
        onSiteCount += 1
        if (!hasCurrentCoiOnFile(info)) {
          missingCoiCount += 1
        }
      }
    })

    return {
      urgentSubCoiCount: urgent,
      foremanSiteCoiStats: { onSiteCount, missingCoiCount },
    }
  }, [role, submissions, activeJob?.id])
  const [savingDay, setSavingDay] = React.useState(false)
  const toolboxTalkDay: ToolboxTalkWeekday = isToolboxTalkWeekday(toolboxPreferredDay)
    ? toolboxPreferredDay
    : getCurrentWeekday()

  const isSameDay = (dateStr?: string) => {
    if (!dateStr) return false
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return false
    const now = new Date()
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    )
  }

  const isWithinCurrentWeek = (dateStr?: string) => {
    if (!dateStr) return false
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return false
    const now = new Date()
    const day = now.getDay()
    const diffToMon = (day === 0 ? -6 : 1) - day
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon)
    startOfWeek.setHours(0, 0, 0, 0)
    return d >= startOfWeek
  }

  const matchesActiveJob = (jobSiteId?: string) =>
    !activeJob?.id || !jobSiteId || jobSiteId === activeJob.id

  const getTaskStatus = (
    moduleType: "daily_checklist" | "toolbox_talk" | "equipment_inspection"
  ): TaskStatus => {
    const hasDraft = submissions.some(
      (s) =>
        s.moduleType === moduleType &&
        s.syncStatus === "draft" &&
        matchesActiveJob(s.jobSiteId)
    )
    if (hasDraft) return "Resume"

    const hasCompleted = submissions.some((s) => {
      if (s.moduleType !== moduleType || s.syncStatus === "draft") return false
      if (!matchesActiveJob(s.jobSiteId)) return false
      return moduleType === "toolbox_talk"
        ? isWithinCurrentWeek(s.createdAt)
        : isSameDay(s.createdAt)
    })
    return hasCompleted ? "Complete" : "Start"
  }

  const v4SetupStats = React.useMemo(() => {
    const setupTemplates = allSiteTemplates.filter(
      (item) =>
        item.checklistPhase === "one_time_setup" ||
        item.triggerType === "scheduled_renewal"
    )
    const stateMap = new Map(setupStates.map((st) => [st.templateItemId, st]))
    let completed = 0
    let pending = 0
    let reopened = 0
    let renewalDue = 0
    const pendingByTrade = new Map<string, number>()

    setupTemplates.forEach((tpl) => {
      const tr = normalizeTradeToV4(tpl.tradeSpecific || "General Contractor")
      const st = stateMap.get(tpl.id)
      const status = st ? st.status : "pending"
      if (status === "completed") {
        completed += 1
      } else {
        if (status === "reopened") reopened += 1
        else if (status === "renewal_due") renewalDue += 1
        else pending += 1
        pendingByTrade.set(tr, (pendingByTrade.get(tr) || 0) + 1)
      }
    })

    return {
      total: setupTemplates.length,
      completed,
      pending,
      reopened,
      renewalDue,
      outstanding: pending + reopened + renewalDue,
      pendingByTrade,
    }
  }, [allSiteTemplates, setupStates])

  const v4DailySummary = React.useMemo(
    () =>
      filterDailyChecklistItemsForToday(
        allSiteTemplates,
        tradeAssignments,
        setupStates
      ),
    [allSiteTemplates, tradeAssignments, setupStates]
  )

  const displayTrades = React.useMemo(() => {
    if (tradeAssignments.length > 0) return tradeAssignments
    return parseAssignedTrades(activeJob?.assignedTrades, activeJob?.trade).map(
      (trade) => ({
        id: `jt-${activeJob?.id || "site"}-${trade}`,
        jobsiteId: activeJob?.id || "",
        trade,
        workStatus: "pending_setup" as const,
        isActiveToday: true,
        activeOperations: [] as string[],
      })
    )
  }, [tradeAssignments, activeJob?.id, activeJob?.assignedTrades, activeJob?.trade])

  const activeOpsSet = React.useMemo(
    () => new Set(v4DailySummary.activeOperations),
    [v4DailySummary.activeOperations]
  )

  const handleToggleTradeToday = async (trade: string, currentActive: boolean) => {
    if (!activeJob?.id) return
    setTogglingTrade(trade)
    try {
      const nextActive = !currentActive
      const res = await checklistV4Service.updateTradeActivity(
        activeJob.id,
        trade,
        { isActiveToday: nextActive }
      )
      if (res.ok) {
        const nextList = displayTrades.map((ta) =>
          normalizeTradeToV4(ta.trade) === normalizeTradeToV4(trade)
            ? { ...ta, isActiveToday: nextActive }
            : ta
        )
        dispatch(setTradeAssignmentsState(nextList))
      } else {
        showToast("Sync Warning", res.error || "Could not update trade status.", "warning")
      }
    } finally {
      setTogglingTrade(null)
    }
  }

  const handleToggleOperationToday = async (opKey: string) => {
    if (!activeJob?.id) return
    const nextEnabled = !activeOpsSet.has(opKey)
    const activeTradeRows = displayTrades.filter((t) => t.isActiveToday)
    const targetTrades = activeTradeRows.length > 0 ? activeTradeRows : displayTrades

    const updatedList = displayTrades.map((ta) => {
      if (!targetTrades.some((t) => t.trade === ta.trade)) return ta
      const prevOps = ta.activeOperations || []
      const nextOps = nextEnabled
        ? Array.from(new Set([...prevOps, opKey]))
        : prevOps.filter((o) => o !== opKey)
      return { ...ta, activeOperations: nextOps }
    })

    dispatch(setTradeAssignmentsState(updatedList))
    await Promise.all(
      updatedList
        .filter((ta) => targetTrades.some((t) => t.trade === ta.trade))
        .map((ta) =>
          checklistV4Service.updateTradeActivity(activeJob.id, ta.trade, {
            activeOperations: ta.activeOperations,
          })
        )
    )
  }

  const tasks = [
    ...((role === "foreman" || supervisor) && isV4Site && v4SetupStats.total > 0
      ? [
          {
            id: "jobsite_setup" as const,
            title:
              language === "es"
                ? "Configuración Inicial de Obra"
                : "One-Time Trade Setup & Renewals",
            subtitle:
              v4SetupStats.outstanding > 0
                ? v4SetupStats.renewalDue > 0
                  ? `Renewal Due (${v4SetupStats.renewalDue}) • ${v4SetupStats.outstanding} total due before work`
                  : v4SetupStats.reopened > 0
                    ? `Revisited (${v4SetupStats.reopened}) • ${v4SetupStats.outstanding} item(s) need verification`
                    : `Pre-Work Setup • ${v4SetupStats.outstanding} Due before trade starts`
                : `Setup Complete (${v4SetupStats.completed}/${v4SetupStats.total}) • Tap to Revisit on Change`,
            status: (v4SetupStats.outstanding === 0
              ? "Complete"
              : v4SetupStats.completed > 0
                ? "Resume"
                : "Start") as TaskStatus,
            icon: HardHat,
            iconBg:
              v4SetupStats.renewalDue > 0
                ? "bg-rose-500/15 text-rose-600"
                : v4SetupStats.reopened > 0
                  ? "bg-violet-500/15 text-violet-600"
                  : v4SetupStats.outstanding > 0
                    ? "bg-amber-500/15 text-amber-600"
                    : "bg-emerald-500/15 text-emerald-600",
          },
        ]
      : []),
    {
      id: "daily_checklist" as const,
      title: language === "es" ? "Checklist Diario de Seguridad" : "Jobsite Safety Checklist",
      subtitle:
        v4DailySummary.isV4Site
          ? v4DailySummary.activeTrades.length === 0
            ? "Select active trades working today to load Daily Checks"
            : `${v4DailySummary.items.length} Daily Checks across ${v4DailySummary.activeTrades.length} Active Trade${v4DailySummary.activeTrades.length === 1 ? "" : "s"}${
                v4DailySummary.activeOperations.length > 0
                  ? ` • ${v4DailySummary.activeOperations.length} Op Trigger`
                  : ""
              }`
          : language === "es"
            ? "Inspección diaria de seguridad en obra"
            : "2-page digital jobsite inspection",
      status: getTaskStatus("daily_checklist"),
      icon: ClipboardCheck,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      id: "toolbox_talk" as const,
      title: language === "es" ? "Plática de Seguridad" : "Toolbox Talk",
      subtitle:
        language === "es"
          ? "Reunión semanal de 15 min y asistencia"
          : "15-min crew huddle & attendance log",
      status: getTaskStatus("toolbox_talk"),
      icon: MessageSquare,
      iconBg: "bg-sky-500/10 text-sky-600",
    },
    {
      id: "equipment_inspection" as const,
      title:
        language === "es"
          ? "Inspección de Equipo / Vehículo"
          : "Equipment / Vehicle Inspection",
      subtitle:
        language === "es"
          ? "Revisión diaria previa de maquinaria y unidades"
          : "Daily pre-shift machinery & vehicle check",
      status: getTaskStatus("equipment_inspection"),
      icon: Truck,
      iconBg: "bg-teal-500/10 text-teal-600",
    },
  ]

  const todayWeekday = getCurrentWeekday()
  const todayTasks = tasks.filter(
    (task) => task.id !== "toolbox_talk" || todayWeekday === toolboxTalkDay
  )

  // Surface unfinished tasks first while keeping next unfinished task clearly highlighted
  const nextUnfinishedId = todayTasks.find((t) => t.status !== "Complete")?.id || null
  const orderedTasks = [
    ...todayTasks.filter((t) => t.status === "Resume"),
    ...todayTasks.filter((t) => t.status === "Start"),
    ...todayTasks.filter((t) => t.status === "Complete"),
  ]

  const jobAddress = [activeJob?.address, activeJob?.cityStateZip].filter(Boolean).join(", ")

  const renderStatusBadge = (status: TaskStatus) => {
    if (status === "Complete") {
      return (
        <Badge className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 gap-1 shrink-0">
          <CheckCircle2 className="size-3" />
          <span>{language === "es" ? "Completo" : "Complete"}</span>
        </Badge>
      )
    }
    if (status === "Resume") {
      return (
        <Badge className="bg-amber-500 text-white font-bold text-[10px] px-2 py-0.5 gap-1 shrink-0">
          <RotateCw className="size-3" />
          <span>{language === "es" ? "Reanudar" : "Resume"}</span>
        </Badge>
      )
    }
    return (
      <Badge className="bg-primary text-white font-bold text-[10px] px-2 py-0.5 gap-1 shrink-0">
        <Play className="size-2.5 fill-current" />
        <span>{language === "es" ? "Iniciar" : "Start"}</span>
      </Badge>
    )
  }

  return (
    <div className="px-4 py-3.5 space-y-5 w-full max-w-full overflow-hidden pb-12">
      {/* 1. TODAY'S TASKS */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
            {language === "es" ? "Tareas de Hoy" : "Today’s Tasks"}
          </h3>
          <span className="text-[10.5px] font-semibold text-muted-foreground">
            {todayTasks.filter((t) => t.status === "Complete").length}/{todayTasks.length}{" "}
            {language === "es" ? "completadas" : "complete"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/30 px-3 py-2">
          <div className="min-w-0">
            <label htmlFor="toolbox-talk-day" className="block text-[11px] font-semibold text-foreground">
              {language === "es" ? "Día de la charla" : "Toolbox Talk day"}
            </label>
            <p className="text-[10px] text-muted-foreground">
              {language === "es"
                ? `Aparece en Tareas de Hoy el ${TOOLBOX_TALK_WEEKDAYS.find((day) => day.value === toolboxTalkDay)?.labelEs}`
                : `Appears in Today’s Tasks on ${toolboxTalkDay}`}
            </p>
          </div>
          <select
            id="toolbox-talk-day" aria-busy={savingDay}
            disabled={savingDay}
            value={toolboxTalkDay}
            onChange={(event) => {
              if (isToolboxTalkWeekday(event.target.value)) {
                setSavingDay(true)
                void setToolboxPreferredDay(event.target.value).finally(() => setSavingDay(false))
              }
            }}
            className="h-8 max-w-32 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {TOOLBOX_TALK_WEEKDAYS.map((day) => (
              <option key={day.value} value={day.value}>
                {language === "es" ? day.labelEs : day.labelEn}
              </option>
            ))}
          </select>
        </div>

        {/* Morning Strip: Active Trades & Operations Today (Foreman V4) */}
        {(role === "foreman" || supervisor) && (isV4Site || displayTrades.length > 0) && (
          <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.04] p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="size-6 rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <HardHat className="size-3.5" />
                </div>
                <span className="text-xs font-bold leading-tight text-foreground">
                  Active Trades Today
                </span>
              </div>
              <button
                type="button"
                aria-expanded={showOpsPicker}
                onClick={() => setShowOpsPicker((prev) => !prev)}
                className={`inline-flex min-h-7 items-center justify-center gap-1.5 text-[11px] leading-none font-semibold px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  showOpsPicker
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                    : "text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20"
                }`}
              >
                <SlidersHorizontal className="size-3 shrink-0" />
                <span>Ops / Events</span>
                {v4DailySummary.activeOperations.length > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold leading-none ${
                      showOpsPicker
                        ? "bg-white/20 text-white"
                        : "bg-indigo-600 text-white dark:bg-indigo-400 dark:text-slate-950"
                    }`}
                  >
                    {v4DailySummary.activeOperations.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-stretch gap-1.5">
              {displayTrades.map((ta) => {
                const pendingCountForTrade = v4SetupStats.pendingByTrade.get(ta.trade) || 0
                return (
                  <button
                    key={ta.trade}
                    type="button"
                    aria-pressed={ta.isActiveToday}
                    disabled={togglingTrade === ta.trade}
                    onClick={() => void handleToggleTradeToday(ta.trade, ta.isActiveToday)}
                    className={`max-w-full min-w-0 min-h-8 px-2.5 py-1.5 rounded-xl text-left text-[11.5px] leading-snug font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                      ta.isActiveToday
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                        : "bg-card text-muted-foreground border-border/80 hover:text-foreground hover:border-border"
                    }`}
                  >
                    <span className="min-w-0 break-words">{ta.trade}</span>
                    {pendingCountForTrade > 0 && (
                      <span
                        className={`shrink-0 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] leading-none font-bold whitespace-nowrap ${
                          ta.isActiveToday
                            ? "bg-amber-400 text-slate-950"
                            : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                        }`}
                        title="Pre-work setup incomplete"
                      >
                        {pendingCountForTrade} Setup
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {showOpsPicker && (
              <div className="pt-2.5 border-t border-indigo-500/20 space-y-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Operations &amp; Events Happening Today
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {V4_OPERATION_TRIGGER_OPTIONS.map((op) => {
                    const active = activeOpsSet.has(op.key)
                    return (
                      <button
                        key={op.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => void handleToggleOperationToday(op.key)}
                        className={`max-w-full min-h-7 px-2.5 py-1 rounded-lg text-left text-[11px] leading-snug font-semibold border transition-colors cursor-pointer break-words ${
                          active
                            ? "bg-amber-500 text-white border-amber-500 shadow-2xs"
                            : "bg-background text-muted-foreground border-border/80 hover:text-foreground"
                        }`}
                      >
                        {language === "es" ? op.labelEs : op.labelEn}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          {orderedTasks.map((task) => {
            const Icon = task.icon
            const isNext = task.id === nextUnfinishedId

            return (
              <button
                key={task.id}
                type="button"
                onClick={() => openModule(task.id)}
                className={`w-full p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 shadow-2xs active:scale-[0.99] group text-left ${
                  isNext
                    ? "border-primary/50 bg-primary/[0.04] hover:bg-primary/[0.08] ring-1 ring-primary/15"
                    : "border-border/80 bg-card hover:bg-muted/40"
                }`}
              >
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform ${task.iconBg}`}
                >
                  <Icon className="size-5" />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-black text-foreground leading-snug">
                      {task.title}
                    </h4>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {renderStatusBadge(task.status)}
                      <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {task.subtitle}
                    </p>
                    {isNext && (
                      <span className="text-[9px] font-black uppercase tracking-wider text-primary bg-primary/10 px-1.5 py-0.5 rounded shrink-0">
                        {language === "es" ? "Siguiente" : "Up Next"}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 2. REPORT */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground px-1">
          {language === "es" ? "Reportar" : "Report"}
        </h3>

        <div className="space-y-2">
          {/* Report an Incident */}
          <button
            type="button"
            onClick={() => setIsIncidentSheetOpen(true)}
            className="w-full p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/5 hover:bg-amber-500/10 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs text-left group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="size-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <AlertTriangle className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-foreground">
                  {language === "es" ? "Reportar un Incidente" : "Report an Incident"}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {language === "es"
                    ? "Lesión, casi accidente, daño a propiedad o incidente vehicular"
                    : "Injury, near miss, property damage, or vehicle incident"}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-amber-600 shrink-0" />
          </button>

          {/* Notify Broker of a Possible Claim */}
          <button
            type="button"
            onClick={() => openModule("claim_alert")}
            className="w-full p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/5 hover:bg-rose-500/10 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs text-left group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="size-10 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ShieldAlert className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-foreground">
                  {language === "es"
                    ? "Notificar al Corredor de un Posible Reclamo"
                    : "Notify Broker of a Possible Claim"}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {brokerDisplay}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-rose-600 shrink-0" />
          </button>

          {/* Emergency Info & Jobsite Address */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="size-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <PhoneCall className="size-4 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black truncate leading-tight">
                  {language === "es" ? "Emergencia y Dirección de Obra" : "Emergency Info & Jobsite Address"}
                </div>
                <div className="text-[10px] text-white/90 truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate">
                    {jobAddress || activeJob.emergencyHospital?.name || "View emergency route"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href="tel:911"
                className="px-2.5 py-1.5 rounded-xl bg-white text-rose-700 font-black text-xs shadow-2xs active:scale-95 transition-transform"
              >
                911
              </a>
              <button
                type="button"
                onClick={() => openModule("emergency_info")}
                className="px-2.5 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 text-white text-[11px] font-bold cursor-pointer transition-colors"
              >
                {language === "es" ? "Emergencia" : "Emergency"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. REQUEST */}
      {!supervisor && (
      <section className="space-y-2">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground px-1">
          {language === "es" ? "Solicitudes" : "Request"}
        </h3>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => openModule("customer_coi")}
            className="w-full p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs text-left group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileSpreadsheet className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-foreground">
                  {language === "es" ? "Solicitar un Certificado" : "Request a Certificate"}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {language === "es"
                    ? "Emitir COI para contratista general o cliente"
                    : "Request proof of insurance (COI) for GC or owner"}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => openModule("schedule_meeting")}
            className="w-full p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs text-left group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="size-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
                <Calendar className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-foreground">
                  {language === "es" ? "Agendar una Reunión" : "Schedule a Meeting"}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {brokerDisplay}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => openModule("loss_control")}
            className="w-full p-3.5 rounded-2xl border border-border/80 bg-card hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs text-left group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="size-9 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
                <Shield className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-black text-foreground">
                  {language === "es"
                    ? "Agendar Visita de Control de Pérdidas"
                    : "Schedule a Loss Control Visit"}
                </h4>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {language === "es"
                    ? "Solicitar auditoría de seguridad en obra"
                    : "Book an on-site safety risk walkaround"}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
          </button>
        </div>
      </section>
      )}

      {/* 4. QUICK OPERATIONS (Keep direct access to certificate request & key field tools) */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground px-1">
          {language === "es" ? "Operaciones Rápidas" : "Quick Operations"}
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => supervisor ? navigate("/?tab=reports") : openModule("customer_coi")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {supervisor ? (language === "es" ? "Informes de seguridad" : "Safety Reports") : language === "es" ? "Solicitar Certificado" : "Request a Certificate"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openModule("subcontractor_coi")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center justify-between gap-2 shadow-2xs group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <FileCheck className="size-4" />
              </div>
              <span className="text-xs font-bold text-foreground truncate">
                {language === "es" ? "Subcontratistas" : "Subcontractor COI"}
              </span>
            </div>
            {role === "boss" && urgentSubCoiCount > 0 && (
              <Badge
                variant="outline"
                className="text-[9px] font-bold px-1.5 py-0 h-5 shrink-0 border-amber-500/40 bg-amber-500/15 text-amber-700"
              >
                {urgentSubCoiCount} Due
              </Badge>
            )}
            {role === "foreman" && foremanSiteCoiStats.missingCoiCount > 0 && (
              <Badge
                variant="outline"
                className="text-[9px] font-bold px-1.5 py-0 h-5 shrink-0 border-rose-500/40 bg-rose-500/15 text-rose-700"
              >
                {foremanSiteCoiStats.missingCoiCount} No COI
              </Badge>
            )}
            {role === "foreman" &&
              foremanSiteCoiStats.missingCoiCount === 0 &&
              foremanSiteCoiStats.onSiteCount > 0 && (
                <Badge
                  variant="outline"
                  className="text-[9px] font-bold px-1.5 py-0 h-5 shrink-0 border-emerald-500/40 bg-emerald-500/15 text-emerald-700"
                >
                  {foremanSiteCoiStats.onSiteCount} On Site
                </Badge>
              )}
          </button>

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

          <button
            type="button"
            onClick={() => supervisor ? openModule("worker_attendance") : openModule("referral")}
            className={`${supervisor ? "" : "col-span-2"} p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs group`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Users className="size-4" />
              </div>
              <span className="text-xs font-bold text-foreground truncate">
                {supervisor ? (language === "es" ? "Asistencia" : "Worker Attendance") : language === "es" ? "Recomendar Empresa" : "Refer a Company"}
              </span>
            </div>
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
          </button>
        </div>
      </section>

      {/* 5. MY COMPANY */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground px-1">
          {language === "es" ? "Mi Empresa" : "My Company"}
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              role === "boss" ? navigate("/?tab=crew") : openModule("my_crew")
            }
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Users className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Mi Cuadrilla" : "My Crew"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openModule("my_jobsites")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <Building2 className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Mis Obras" : "My Jobsites"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openModule("company_contacts")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Contact className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Contactos" : "Company Contacts"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openModule("certifications")}
            className="p-3 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 text-left transition-all cursor-pointer flex items-center gap-2.5 shadow-2xs group"
          >
            <div className="size-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0">
              <Award className="size-4" />
            </div>
            <span className="text-xs font-bold text-foreground truncate">
              {language === "es" ? "Certificaciones" : "Employee Certifications"}
            </span>
          </button>
        </div>
      </section>

      {/* SYNC QUEUE BAR */}
      <button
        type="button"
        onClick={() => navigate("/sync")}
        className="w-full p-3 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-between text-xs cursor-pointer hover:bg-muted/70 transition-colors shadow-2xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <RefreshCw className="size-3.5 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">
            {pendingCount > 0
              ? `${pendingCount} items waiting to sync`
              : isOnline
              ? "All records synced"
              : "Offline mode"}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-bold text-primary shrink-0">
          <span>{language === "es" ? "Ver Cola" : "Sync Queue"}</span>
          <ChevronRight className="size-3" />
        </div>
      </button>

      {/* Report an Incident Category Picker Sheet */}
      <Sheet
        open={isIncidentSheetOpen}
        onOpenChange={setIsIncidentSheetOpen}
        side="bottom"
      >
        <SheetHeader className="mb-3">
          <SheetTitle className="text-base font-black text-foreground">
            {language === "es" ? "Reportar un Incidente" : "Report an Incident"}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            {language === "es"
              ? "Selecciona el tipo de incidente ocurrido en la obra."
              : "Select the type of incident to route to the right reporting form."}
          </SheetDescription>
        </SheetHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2">
          <button
            type="button"
            onClick={() => {
              setIsIncidentSheetOpen(false)
              navigate("/modules/claim-alert?type=wc")
            }}
            className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/10 flex items-center gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="size-9 rounded-xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0">
              <UserX className="size-4.5" />
            </div>
            <div>
              <p className="text-xs font-black text-foreground">Injury</p>
              <p className="text-[10.5px] text-muted-foreground">Worker injury or medical incident</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsIncidentSheetOpen(false)
              openModule("near_miss")
            }}
            className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 flex items-center gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="size-9 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-4.5" />
            </div>
            <div>
              <p className="text-xs font-black text-foreground">Near Miss</p>
              <p className="text-[10.5px] text-muted-foreground">Hazard observation or close call</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsIncidentSheetOpen(false)
              navigate("/modules/claim-alert?type=gl")
            }}
            className="p-3.5 rounded-2xl border border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/10 flex items-center gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="size-9 rounded-xl bg-purple-500/15 text-purple-600 flex items-center justify-center shrink-0">
              <Building className="size-4.5" />
            </div>
            <div>
              <p className="text-xs font-black text-foreground">Property Damage</p>
              <p className="text-[10.5px] text-muted-foreground">Third-party or site property damage</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsIncidentSheetOpen(false)
              navigate("/modules/claim-alert?type=auto")
            }}
            className="p-3.5 rounded-2xl border border-sky-500/30 bg-sky-500/5 hover:bg-sky-500/10 flex items-center gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="size-9 rounded-xl bg-sky-500/15 text-sky-600 flex items-center justify-center shrink-0">
              <Car className="size-4.5" />
            </div>
            <div>
              <p className="text-xs font-black text-foreground">Vehicle Incident</p>
              <p className="text-[10.5px] text-muted-foreground">Company truck or auto collision</p>
            </div>
          </button>
        </div>
      </Sheet>
    </div>
  )
}
