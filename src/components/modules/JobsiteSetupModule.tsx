import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { useAppDispatch, useAppSelector } from "@/store"
import {
  fetchSiteV4State,
  setTradeAssignmentsState,
  upsertSetupStateLocal,
} from "@/store/checklistSlice"
import {
  CHECKLIST_TRIGGER_LABELS,
  SETUP_REOPEN_REASONS,
  normalizeTradeToV4,
  parseAssignedTrades,
} from "@/data/checklistV4Constants"
import { checklistV4Service } from "@/services/checklistV4Service"
import { validateDescriptiveText } from "@/lib/utils"
import type {
  ChecklistItem,
  JobsiteSetupItemState,
  SetupItemStatus,
  SetupReopenReason,
} from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HardHat,
  History,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"

interface SetupRowView {
  template: ChecklistItem
  state: JobsiteSetupItemState | null
  status: SetupItemStatus
  trade: string
}

export function JobsiteSetupModule() {
  const [searchParams] = useSearchParams()
  const dispatch = useAppDispatch()
  const { closeModule, activeJob, foremanName, language, showToast } = useApp()
  const { allSiteTemplates, tradeAssignments, setupStates, v4Loading } =
    useAppSelector((state) => state.checklist)

  const [selectedTradeState, setSelectedTradeState] = React.useState<string>("")
  const [busyItemId, setBusyItemId] = React.useState<string | null>(null)
  const [noteInputByItem, setNoteInputByItem] = React.useState<Record<string, string>>({})
  const [expandedNoteItemId, setExpandedNoteItemId] = React.useState<string | null>(null)
  const [expandedHistoryId, setExpandedHistoryId] = React.useState<string | null>(null)

  // Bulk "Report Site / Scope Change" Revisit Sheet
  const [isRevisitSheetOpen, setIsRevisitSheetOpen] = React.useState(false)
  const [reopenReason, setReopenReason] = React.useState<SetupReopenReason>("site_conditions")
  const [reopenNotes, setReopenNotes] = React.useState("")
  const [reopenSelectedIds, setReopenSelectedIds] = React.useState<string[]>([])
  const [isReopening, setIsReopening] = React.useState(false)

  // Ensure latest V4 state is fetched when module mounts
  React.useEffect(() => {
    if (!activeJob?.id) return
    void dispatch(
      fetchSiteV4State({
        jobsiteId: activeJob.id,
        assignedTrades: activeJob.assignedTrades,
        legacyTrade: activeJob.trade,
      })
    )
  }, [dispatch, activeJob?.id, activeJob?.assignedTrades, activeJob?.trade])

  const setupTemplates = React.useMemo(
    () =>
      allSiteTemplates.filter(
        (item) =>
          item.checklistPhase === "one_time_setup" ||
          item.triggerType === "scheduled_renewal"
      ),
    [allSiteTemplates]
  )

  const siteAssignedTrades = activeJob?.assignedTrades
  const siteLegacyTrade = activeJob?.trade

  const availableTrades = React.useMemo(() => {
    const fromSite = parseAssignedTrades(siteAssignedTrades, siteLegacyTrade)
    const fromRows = tradeAssignments.map((t) => normalizeTradeToV4(t.trade))
    const fromTemplates = setupTemplates.map((t) =>
      normalizeTradeToV4(t.tradeSpecific || "General Contractor")
    )
    return Array.from(new Set([...fromSite, ...fromRows, ...fromTemplates]))
  }, [siteAssignedTrades, siteLegacyTrade, tradeAssignments, setupTemplates])

  const requestedTrade = searchParams.get("trade")
  const normalizedRequested = requestedTrade ? normalizeTradeToV4(requestedTrade) : ""
  const activeTrade =
    selectedTradeState && availableTrades.includes(selectedTradeState)
      ? selectedTradeState
      : normalizedRequested && availableTrades.includes(normalizedRequested)
        ? normalizedRequested
        : availableTrades[0] || "General Contractor"

  const stateByTemplateId = React.useMemo(() => {
    const map = new Map<string, JobsiteSetupItemState>()
    setupStates.forEach((st) => {
      map.set(st.templateItemId, st)
    })
    return map
  }, [setupStates])

  const allSetupRows: SetupRowView[] = React.useMemo(() => {
    return setupTemplates.map((template) => {
      const st = stateByTemplateId.get(template.id) || null
      const status: SetupItemStatus = st ? st.status : "pending"
      const trade = normalizeTradeToV4(template.tradeSpecific || "General Contractor")
      return { template, state: st, status, trade }
    })
  }, [setupTemplates, stateByTemplateId])

  const tradeProgressMap = React.useMemo(() => {
    const map = new Map<
      string,
      { total: number; completed: number; pending: number; reopened: number; renewalDue: number }
    >()
    availableTrades.forEach((tr) => {
      map.set(tr, { total: 0, completed: 0, pending: 0, reopened: 0, renewalDue: 0 })
    })
    allSetupRows.forEach((row) => {
      const entry = map.get(row.trade) || {
        total: 0,
        completed: 0,
        pending: 0,
        reopened: 0,
        renewalDue: 0,
      }
      entry.total += 1
      if (row.status === "completed") entry.completed += 1
      else if (row.status === "reopened") entry.reopened += 1
      else if (row.status === "renewal_due") entry.renewalDue += 1
      else entry.pending += 1
      map.set(row.trade, entry)
    })
    return map
  }, [availableTrades, allSetupRows])

  const activeTradeRows = React.useMemo(() => {
    const rows = allSetupRows.filter((r) => r.trade === activeTrade)
    const priority: Record<SetupItemStatus, number> = {
      renewal_due: 0,
      reopened: 1,
      pending: 2,
      completed: 3,
    }
    return [...rows].sort(
      (a, b) =>
        priority[a.status] - priority[b.status] ||
        (a.template.sortOrder ?? 0) - (b.template.sortOrder ?? 0)
    )
  }, [allSetupRows, activeTrade])

  const overallStats = React.useMemo(() => {
    let completed = 0
    let pending = 0
    let reopened = 0
    let renewalDue = 0
    allSetupRows.forEach((r) => {
      if (r.status === "completed") completed += 1
      else if (r.status === "reopened") reopened += 1
      else if (r.status === "renewal_due") renewalDue += 1
      else pending += 1
    })
    return {
      total: allSetupRows.length,
      completed,
      pending,
      reopened,
      renewalDue,
      outstanding: pending + reopened + renewalDue,
    }
  }, [allSetupRows])

  const completedRowsInActiveTrade = React.useMemo(
    () => activeTradeRows.filter((r) => r.status === "completed"),
    [activeTradeRows]
  )

  const activeTradeAssignment = React.useMemo(
    () => tradeAssignments.find((t) => normalizeTradeToV4(t.trade) === activeTrade) || null,
    [tradeAssignments, activeTrade]
  )

  const handleCompleteItem = async (row: SetupRowView) => {
    if (!activeJob?.id) return
    const notes = noteInputByItem[row.template.id] || ""
    const noteErr = notes.trim()
      ? validateDescriptiveText(notes, "Verification Notes", "en", 3, false)
      : null
    if (noteErr) {
      showToast("Invalid Notes", noteErr, "warning")
      return
    }
    setBusyItemId(row.template.id)
    try {
      const res = await checklistV4Service.completeSetupItem({
        jobsiteId: activeJob.id,
        templateItem: row.template,
        existingState: row.state,
        completedBy: foremanName || "Field Superintendent",
        notes,
      })

      if (!res.ok || !res.updatedState) {
        showToast("Save Error", res.error || "Failed to mark setup item complete.", "error")
        return
      }

      dispatch(upsertSetupStateLocal(res.updatedState))
      setExpandedNoteItemId(null)

      // Check if this completes all setup items for the trade
      const remainingForTrade = activeTradeRows.filter(
        (r) => r.template.id !== row.template.id && r.status !== "completed"
      )
      if (remainingForTrade.length === 0) {
        await checklistV4Service.updateTradeActivity(activeJob.id, activeTrade, {
          workStatus: "active",
          isActiveToday: true,
        })
        const updatedAssignments = tradeAssignments.map((ta) =>
          normalizeTradeToV4(ta.trade) === activeTrade
            ? { ...ta, workStatus: "active" as const, isActiveToday: true }
            : ta
        )
        dispatch(setTradeAssignmentsState(updatedAssignments))
        showToast(
          `${activeTrade} Setup Complete`,
          "All pre-work setup items verified. Trade is cleared and marked Active Today.",
          "success"
        )
      } else {
        showToast(
          "Setup Item Verified",
          `${remainingForTrade.length} setup item(s) remaining for ${activeTrade}.`,
          "success"
        )
      }
    } finally {
      setBusyItemId(null)
    }
  }

  const openRevisitSheetFor = (preselectedTemplateIds?: string[]) => {
    const initial =
      preselectedTemplateIds && preselectedTemplateIds.length > 0
        ? preselectedTemplateIds
        : completedRowsInActiveTrade.map((r) => r.template.id)
    setReopenSelectedIds(initial)
    setReopenNotes("")
    setIsRevisitSheetOpen(true)
  }

  const handleToggleReopenId = (id: string) => {
    setReopenSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleConfirmReopen = async () => {
    if (!activeJob?.id || reopenSelectedIds.length === 0) return
    const reopenErr = reopenNotes.trim()
      ? validateDescriptiveText(reopenNotes, "Change Details / Notes", "en", 3, false)
      : null
    if (reopenErr) {
      showToast("Invalid Notes", reopenErr, "warning")
      return
    }
    setIsReopening(true)
    try {
      const selectedRows = activeTradeRows.filter((r) =>
        reopenSelectedIds.includes(r.template.id)
      )
      const res = await checklistV4Service.reopenSetupItems({
        jobsiteId: activeJob.id,
        items: selectedRows.map((r) => ({
          templateItem: r.template,
          existingState: r.state,
        })),
        reason: reopenReason,
        notes: reopenNotes,
        reopenedBy: foremanName || "Field Superintendent",
      })

      if (!res.ok) {
        showToast("Reopen Failed", res.error || "Could not reopen setup items.", "error")
        return
      }

      await dispatch(
        fetchSiteV4State({
          jobsiteId: activeJob.id,
          assignedTrades: activeJob.assignedTrades,
          legacyTrade: activeJob.trade,
        })
      )
      setIsRevisitSheetOpen(false)
      showToast(
        "Setup Items Reopened",
        `${selectedRows.length} item(s) moved back to Today's Tasks for re-verification.`,
        "warning"
      )
    } finally {
      setIsReopening(false)
    }
  }

  const handleToggleActiveToday = async () => {
    if (!activeJob?.id) return
    const nextActive = !(activeTradeAssignment?.isActiveToday ?? false)
    const res = await checklistV4Service.updateTradeActivity(activeJob.id, activeTrade, {
      isActiveToday: nextActive,
    })
    if (res.ok) {
      const nextList = tradeAssignments.map((ta) =>
        normalizeTradeToV4(ta.trade) === activeTrade
          ? { ...ta, isActiveToday: nextActive }
          : ta
      )
      dispatch(setTradeAssignmentsState(nextList))
      showToast(
        nextActive ? `${activeTrade} Active Today` : `${activeTrade} Standby`,
        nextActive
          ? "Daily Jobsite Checks for this trade are now loaded."
          : "Daily Jobsite Checks paused while trade is off site.",
        "info"
      )
    }
  }

  const activeProgress = tradeProgressMap.get(activeTrade) || {
    total: 0,
    completed: 0,
    pending: 0,
    reopened: 0,
    renewalDue: 0,
  }
  const activeOutstanding =
    activeProgress.pending + activeProgress.reopened + activeProgress.renewalDue

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-14">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge
          variant="outline"
          className="text-[10px] font-bold border-primary/30 text-primary"
        >
          V4 Pre-Work Setup
        </Badge>
      </div>

      {/* Hero Summary Card */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/12 via-primary/5 to-card p-4 space-y-3 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-sm font-black text-foreground leading-snug">
              {language === "es"
                ? "Configuración Previa de Obra"
                : "One-Time Jobsite Setup & Renewals"}
            </h2>
            <p className="text-xs text-muted-foreground truncate">
              {activeJob.name}
            </p>
          </div>
          <Badge
            variant="outline"
            className={`text-[10px] font-bold shrink-0 ${
              overallStats.outstanding === 0 && overallStats.total > 0
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700"
                : "border-amber-500/40 bg-amber-500/15 text-amber-700"
            }`}
          >
            {overallStats.completed}/{overallStats.total} Verified
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-background/80 border border-border/60 p-2 text-center">
            <span className="text-sm font-black text-amber-600 block">
              {overallStats.pending}
            </span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              Due Pre-Work
            </span>
          </div>
          <div className="rounded-2xl bg-background/80 border border-border/60 p-2 text-center">
            <span className="text-sm font-black text-violet-600 block">
              {overallStats.reopened}
            </span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              Revisited
            </span>
          </div>
          <div className="rounded-2xl bg-background/80 border border-border/60 p-2 text-center">
            <span className="text-sm font-black text-rose-600 block">
              {overallStats.renewalDue}
            </span>
            <span className="text-[10px] font-semibold text-muted-foreground">
              Renewal Due
            </span>
          </div>
        </div>
      </div>

      {/* Trade Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {availableTrades.map((trade) => {
          const prog = tradeProgressMap.get(trade)
          const remaining =
            (prog?.pending ?? 0) + (prog?.reopened ?? 0) + (prog?.renewalDue ?? 0)
          const isSelected = trade === activeTrade
          return (
            <button
              key={trade}
              type="button"
              onClick={() => setSelectedTradeState(trade)}
              className={`px-3 py-2 rounded-2xl text-xs font-bold shrink-0 flex items-center gap-1.5 border transition-all cursor-pointer ${
                isSelected
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-foreground border-border/80 hover:bg-muted/50"
              }`}
            >
              <HardHat className="size-3.5 shrink-0" />
              <span>{trade}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : remaining > 0
                      ? "bg-amber-500/20 text-amber-700"
                      : "bg-emerald-500/20 text-emerald-700"
                }`}
              >
                {remaining > 0 ? `${remaining} ${language === "es" ? "Pend." : "Due"}` : (language === "es" ? "Listo" : "Ready")}
              </span>
            </button>
          )
        })}
      </div>

      {/* Active Trade Action Bar */}
      <div className="rounded-2xl border border-border/80 bg-card p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-foreground">{activeTrade}</span>
            <Badge
              variant="outline"
              className={`text-[9.5px] font-bold ${
                activeOutstanding === 0 && activeProgress.total > 0
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-700"
              }`}
            >
              {activeOutstanding === 0 && activeProgress.total > 0
                ? (language === "es" ? "Pre-Inicio Listo" : "Pre-Work Cleared")
                : `${activeOutstanding} ${language === "es" ? "Pendientes Antes de Obra" : "Due Before Work"}`}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {activeProgress.completed}/{activeProgress.total} {language === "es" ? "puntos de configuración completados" : "setup items completed"}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={activeTradeAssignment?.isActiveToday ? "default" : "outline"}
            onClick={() => void handleToggleActiveToday()}
            className="text-[11px] font-bold gap-1 h-8 cursor-pointer"
          >
            <Play className="size-3" />
            <span>
              {activeTradeAssignment?.isActiveToday
                ? (language === "es" ? "Activo Hoy" : "Active Today")
                : (language === "es" ? "Marcar Activo Hoy" : "Mark Active Today")}
            </span>
          </Button>

          {completedRowsInActiveTrade.length > 0 && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => openRevisitSheetFor()}
              className="text-[11px] font-bold gap-1 h-8 border-violet-500/40 text-violet-700 hover:bg-violet-500/10 cursor-pointer"
            >
              <RotateCcw className="size-3" />
              <span>{language === "es" ? "Reportar Cambio en Obra" : "Report Site Change"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Items List */}
      {v4Loading && activeTradeRows.length === 0 ? (
        <div className="rounded-3xl border border-border/80 bg-card p-6 text-center text-xs text-muted-foreground">
          Loading {activeTrade} V4 setup requirements...
        </div>
      ) : activeTradeRows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border p-6 text-center space-y-2 bg-card">
          <ClipboardCheck className="size-7 text-muted-foreground mx-auto opacity-60" />
          <p className="text-xs font-bold text-foreground">
            No One-Time Setup Items for {activeTrade}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Ensure the V4 checklist library is seeded in the Admin Dashboard or mark this trade Active Today for daily checks.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeTradeRows.map((row) => {
            const { template, state, status } = row
            const isCompleted = status === "completed"
            const isReopened = status === "reopened"
            const isRenewalDue = status === "renewal_due"
            const triggerMeta =
              CHECKLIST_TRIGGER_LABELS[template.triggerType || "pre_work"]

            const cardBorder = isRenewalDue
              ? "border-rose-500/45 bg-rose-500/[0.04]"
              : isReopened
                ? "border-violet-500/45 bg-violet-500/[0.04]"
                : isCompleted
                  ? "border-emerald-500/35 bg-emerald-500/[0.03]"
                  : "border-amber-500/35 bg-card"

            return (
              <div
                key={template.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 shadow-2xs transition-all ${cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge
                        variant="outline"
                        className="text-[9.5px] font-bold bg-background"
                      >
                        {template.sectionTitle || triggerMeta.shortLabel}
                      </Badge>
                      {template.renewalIntervalDays && (
                        <Badge
                          variant="outline"
                          className="text-[9.5px] font-mono border-sky-500/35 text-sky-700 bg-sky-500/10 gap-1"
                        >
                          <CalendarClock className="size-2.5" />
                          <span>Every {template.renewalIntervalDays}d</span>
                        </Badge>
                      )}
                      {template.oshaRef && (
                        <span className="text-[9.5px] font-mono text-muted-foreground">
                          {template.oshaRef}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-foreground leading-snug">
                      {language === "es" && template.labelEs
                        ? template.labelEs
                        : template.labelEn}
                    </p>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-[9.5px] font-bold shrink-0 ${
                      isCompleted
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700"
                        : isRenewalDue
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-700"
                          : isReopened
                            ? "border-violet-500/40 bg-violet-500/15 text-violet-700"
                            : "border-amber-500/40 bg-amber-500/15 text-amber-700"
                    }`}
                  >
                    {isCompleted
                      ? (language === "es" ? "Verificado" : "Verified")
                      : isRenewalDue
                        ? (language === "es" ? "Renovación Pendiente" : "Renewal Due")
                        : isReopened
                          ? (language === "es" ? "Revisado" : "Revisited")
                          : (language === "es" ? "Pendiente Pre-Inicio" : "Due Pre-Work")}
                  </Badge>
                </div>

                {template.renewalRuleNote && (
                  <p className="text-[10.5px] text-muted-foreground">
                    {template.renewalRuleNote}
                  </p>
                )}

                {isReopened && state?.reopenReason && (
                  <div className="rounded-xl bg-violet-500/10 border border-violet-500/25 p-2.5 text-[11px] text-violet-900 dark:text-violet-200 space-y-0.5">
                    <p className="font-bold">
                      Reopened:{" "}
                      {SETUP_REOPEN_REASONS.find((r) => r.value === state.reopenReason)
                        ?.labelEn || state.reopenReason}
                    </p>
                    {state.reopenNotes && <p>{state.reopenNotes}</p>}
                  </div>
                )}

                {state?.completedAt && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                    <span>
                      Last verified by <strong>{state.completedBy || "Foreman"}</strong> •{" "}
                      {new Date(state.completedAt).toLocaleDateString()}
                    </span>
                    {state.nextDueAt && (
                      <span className="font-mono font-semibold text-foreground">
                        Next Due: {new Date(state.nextDueAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                )}

                {expandedNoteItemId === template.id && !isCompleted && (
                  <div className="space-y-1">
                    {(() => {
                      const val = noteInputByItem[template.id] || ""
                      const err = val.trim()
                        ? validateDescriptiveText(val, "Verification Notes", "en", 3, false)
                        : null
                      return (
                        <>
                          <Input
                            value={val}
                            maxLength={250}
                            aria-invalid={Boolean(err)}
                            onChange={(e) =>
                              setNoteInputByItem((prev) => ({
                                ...prev,
                                [template.id]: e.target.value,
                              }))
                            }
                            placeholder="Optional verification notes (e.g., Permit #, staging area)..."
                            className={`h-9 text-xs rounded-xl ${err ? "border-destructive" : ""}`}
                          />
                          {err && (
                            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                              {err}
                            </p>
                          )}
                        </>
                      )
                    })()}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
                  <div className="flex items-center gap-1.5">
                    {state && state.history && state.history.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId((prev) =>
                            prev === template.id ? null : template.id
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <History className="size-3" />
                        <span>History ({state.history.length})</span>
                      </button>
                    )}
                    {!isCompleted && expandedNoteItemId !== template.id && (
                      <button
                        type="button"
                        onClick={() => setExpandedNoteItemId(template.id)}
                        className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        + Add Note
                      </button>
                    )}
                  </div>

                  {!isCompleted ? (
                    <Button
                      type="button"
                      size="xs"
                      disabled={busyItemId === template.id}
                      onClick={() => void handleCompleteItem(row)}
                      className="text-[11px] font-bold gap-1 h-8 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>
                        {busyItemId === template.id ? (language === "es" ? "Guardando..." : "Saving...") : (language === "es" ? "Verificar y Completar" : "Verify & Complete")}
                      </span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => openRevisitSheetFor([template.id])}
                      className="text-[11px] font-bold gap-1 h-7.5 cursor-pointer"
                    >
                      <RefreshCw className="size-3" />
                      <span>{language === "es" ? "Revisar Elemento" : "Revisit Item"}</span>
                    </Button>
                  )}
                </div>

                {expandedHistoryId === template.id && state?.history && (
                  <div className="space-y-1.5 pt-2 border-t border-border/50">
                    {state.history.map((h, i) => (
                      <div
                        key={i}
                        className="text-[10.5px] bg-muted/40 rounded-lg p-2 flex items-start justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold capitalize">{h.action}</span> by{" "}
                          <span>{h.actor}</span>
                          {h.reason ? ` (${h.reason})` : ""}
                          {h.notes ? ` — ${h.notes}` : ""}
                        </div>
                        <span className="text-[9.5px] font-mono text-muted-foreground shrink-0">
                          {new Date(h.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Revisit / Report Site Condition Change Sheet */}
      <Sheet open={isRevisitSheetOpen} onOpenChange={setIsRevisitSheetOpen} side="bottom">
        <SheetHeader className="mb-3">
          <SheetTitle className="text-base font-black text-foreground flex items-center gap-2">
            <RotateCcw className="size-4 text-violet-600" />
            <span>{language === "es" ? `Revisar Puntos (${activeTrade})` : `Revisit Setup Items (${activeTrade})`}</span>
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            {language === "es"
              ? "Reabrir verificaciones previas al trabajo cuando cambien el área, fase, cuadrilla, equipo o condiciones."
              : "Reopen affected pre-work setup checks when work area, phase, crew, equipment, or site conditions change."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-3 pb-3 max-h-[70vh] overflow-y-auto">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              {language === "es" ? "¿Qué Cambió en Obra?" : "What Changed on Site?"}
            </label>
            <select
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value as SetupReopenReason)}
              className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground"
            >
              {SETUP_REOPEN_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {language === "es" ? r.labelEs : r.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              Change Details / Notes
            </label>
            {(() => {
              const reopenInlineErr = reopenNotes.trim()
                ? validateDescriptiveText(reopenNotes, "Change Details / Notes", "en", 3, false)
                : null
              return (
                <>
                  <Input
                    value={reopenNotes}
                    maxLength={250}
                    aria-invalid={Boolean(reopenInlineErr)}
                    onChange={(e) => setReopenNotes(e.target.value)}
                    placeholder="e.g. Crew shifted to Phase 2 East Deck / new crane arriving"
                    className={`text-xs h-9 rounded-xl ${reopenInlineErr ? "border-destructive" : ""}`}
                  />
                  {reopenInlineErr && (
                    <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                      {reopenInlineErr}
                    </p>
                  )}
                </>
              )
            })()}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                Select Completed Items to Revisit ({reopenSelectedIds.length})
              </label>
              <button
                type="button"
                onClick={() =>
                  setReopenSelectedIds(
                    reopenSelectedIds.length === completedRowsInActiveTrade.length
                      ? []
                      : completedRowsInActiveTrade.map((r) => r.template.id)
                  )
                }
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                {reopenSelectedIds.length === completedRowsInActiveTrade.length
                  ? "Clear All"
                  : "Select All"}
              </button>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {completedRowsInActiveTrade.map((row) => {
                const checked = reopenSelectedIds.includes(row.template.id)
                return (
                  <label
                    key={row.template.id}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      checked
                        ? "border-violet-500/40 bg-violet-500/10"
                        : "border-border bg-background"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleReopenId(row.template.id)}
                      className="mt-0.5 accent-violet-600"
                    />
                    <span className="leading-snug font-medium text-foreground">
                      {row.template.labelEn}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsRevisitSheetOpen(false)}
              className="flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer"
            >
              {language === "es" ? "Cancelar" : "Cancel"}
            </Button>
            <Button
              type="button"
              disabled={reopenSelectedIds.length === 0 || isReopening}
              onClick={() => void handleConfirmReopen()}
              className="flex-1 h-10 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white cursor-pointer gap-1.5"
            >
              <Clock className="size-3.5" />
              <span>
                {isReopening
                  ? (language === "es" ? "Reabriendo..." : "Reopening...")
                  : (language === "es" ? `Reabrir (${reopenSelectedIds.length})` : `Reopen (${reopenSelectedIds.length}) for Verification`)}
              </span>
            </Button>
          </div>
        </div>
      </Sheet>

      <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs flex items-center justify-between text-muted-foreground">
        <span className="flex items-center gap-1.5 text-[11px] font-medium">
          <ShieldCheck className="size-3.5 text-primary" />
          Pre-Work Setup &amp; Renewals
        </span>
        <span className="text-[10px] font-mono font-bold text-foreground">
          Two-way Admin Sync Active
        </span>
      </div>
    </div>
  )
}
