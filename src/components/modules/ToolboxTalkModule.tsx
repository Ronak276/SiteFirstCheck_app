import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { toolboxService } from "@/services"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { ToolboxTopic } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { validateDescriptiveText } from "@/lib/utils"
import { SignaturePad } from "@/components/common/SignaturePad"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import { VoiceAudioPlayer } from "@/components/common/VoiceAudioPlayer"
import { generateComplianceReportHTML, openReportPrintPreview } from "@/lib/pdfGenerator"
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Users,
  Mic,
  Clock,
  Send,
  Save,
  ChevronRight,
  Search,
  X,
  CheckSquare,
  Square,
  AlertCircle,
  Loader2,
  Check,
  UserPlus,
  CalendarCheck2,
  FileText,
  ExternalLink,
} from "lucide-react"

export function ToolboxTalkModule() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const {
    closeModule,
    activeJob,
    companyName,
    companyId,
    crew,
    role,
    addWorkerToCrew,
    openVoiceModal,
    submissions,
    addSubmission,
    removeSubmission,
    language,
    t,
    bossEmail,
    foremanName,
    showToast,
  } = useApp()

  // Dynamic Topics loaded directly from Supabase
  const [topics, setTopics] = React.useState<ToolboxTopic[]>([])
  const [isLoadingTopics, setIsLoadingTopics] = React.useState<boolean>(true)
  const [selectedTopic, setSelectedTopic] = React.useState<ToolboxTopic | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [filterMode, setFilterMode] = React.useState<"recommended" | "recent" | "all">("all")

  // Modal & Form States
  const [showQRModal, setShowQRModal] = React.useState(false)
  const [showAddWorkerModal, setShowAddWorkerModal] = React.useState(false)
  const [newWorkerName, setNewWorkerName] = React.useState("")
  const [newWorkerRole, setNewWorkerRole] = React.useState("")
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [customNotes, setCustomNotes] = React.useState("")
  const [notesAudioUri, setNotesAudioUri] = React.useState("")
  const [notesAudioDuration, setNotesAudioDuration] = React.useState<number | undefined>(undefined)
  const [selectedAttendeeIds, setSelectedAttendeeIds] = React.useState<string[]>([])
  const [activeTab, setActiveTab] = React.useState<"details" | "attendance" | "sign">("details")
  const [resumedDraftId, setResumedDraftId] = React.useState<string | null>(null)
  const restoredDraftKeyRef = React.useRef<string | null>(null)
  const restoredCrewKeyRef = React.useRef<string | null>(null)
  // Weekly Site Completion Status (Advisory — never locks attendance)
  const [siteWeeklyRecord, setSiteWeeklyRecord] = React.useState<{
    isCompletedThisWeek: boolean
    latestSubmission?: Record<string, unknown>
  }>({ isCompletedThisWeek: false })

  const loadTopics = React.useCallback(async () => {
    setIsLoadingTopics(true)
    const data = await toolboxService.fetchTopics({ companyName, companyId })
    setTopics(data)
    setIsLoadingTopics(false)
  }, [companyName, companyId])

  // 1. Fetch live company-scoped topics from Supabase + Realtime sync with Admin Portal
  React.useEffect(() => {
    let mounted = true
    let debounceTimer: ReturnType<typeof setTimeout> | null = null

    async function initTopics() {
      setIsLoadingTopics(true)
      const data = await toolboxService.fetchTopics({ companyName, companyId })
      if (mounted) {
        setTopics(data)
        setIsLoadingTopics(false)
      }
    }
    void initTopics()

    if (!isSupabaseConfigured) {
      return () => {
        mounted = false
      }
    }

    const chName = "toolbox_topics_live_sync"
    try {
      supabase.removeChannel(supabase.channel(chName))
      supabase
        .channel(chName)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "toolbox_topics" },
          () => {
            if (debounceTimer) clearTimeout(debounceTimer)
            debounceTimer = setTimeout(() => {
              if (mounted) void loadTopics()
            }, 600)
          }
        )
        .subscribe()
    } catch (err) {
      console.warn("[ToolboxTalkModule] Realtime topics sync warning:", err)
    }

    return () => {
      mounted = false
      if (debounceTimer) clearTimeout(debounceTimer)
      try {
        supabase.removeChannel(supabase.channel(chName))
      } catch {}
    }
  }, [companyName, companyId, loadTopics])

  // 1b. Verify Weekly Site Submission Status (Advisory only)
  React.useEffect(() => {
    let mounted = true
    async function verifyWeeklyStatus() {
      try {
        const checkResult = await toolboxService.checkSiteWeeklySubmission(activeJob.id)
        if (mounted) {
          setSiteWeeklyRecord(checkResult)
        }
      } catch (err) {
        console.warn("[ToolboxTalkModule] Error checking weekly status:", err)
      }
    }
    void verifyWeeklyStatus()
    return () => {
      mounted = false
    }
  }, [activeJob.id])

  const draftIdParam = searchParams.get("draftId")
  const resumeDraftParam = searchParams.get("resumeDraft") === "true"

  const targetDraft = React.useMemo(() => {
    if (draftIdParam) {
      return (
        submissions.find(
          (s) =>
            s.id === draftIdParam &&
            s.moduleType === "toolbox_talk" &&
            s.syncStatus === "draft"
        ) || null
      )
    }
    if (resumeDraftParam) {
      return (
        submissions.find(
          (s) => s.moduleType === "toolbox_talk" && s.syncStatus === "draft"
        ) || null
      )
    }
    return null
  }, [submissions, draftIdParam, resumeDraftParam])

  // Restore saved topic, notes, signature, and tab when resuming a draft
  React.useEffect(() => {
    if (!targetDraft || topics.length === 0) return
    if (restoredDraftKeyRef.current === targetDraft.id) return

    const d = (targetDraft.data || {}) as Record<string, unknown>
    const matchedTopic =
      topics.find((topic) => topic.id === d.topicId) ||
      topics.find((topic) => topic.number === d.topicNumber) ||
      topics.find(
        (topic) => topic.titleEn === d.topicTitle || topic.titleEs === d.topicTitle
      )

    if (!matchedTopic) return

    restoredDraftKeyRef.current = targetDraft.id
    setResumedDraftId(targetDraft.id)
    setSelectedTopic(matchedTopic)
    setCustomNotes(typeof d.notes === "string" ? d.notes : "")
    setSignatureData(targetDraft.signatureUri || "")
    setActiveTab(
      d.activeTab === "details" || d.activeTab === "attendance" || d.activeTab === "sign"
        ? d.activeTab
        : "sign"
    )
  }, [targetDraft, topics])

  // Restore saved attendee selections once crew has loaded
  React.useEffect(() => {
    if (!targetDraft || crew.length === 0) return
    if (restoredCrewKeyRef.current === targetDraft.id) return

    const d = (targetDraft.data || {}) as Record<string, unknown>
    const savedIds = Array.isArray(d.attendeeIds) ? (d.attendeeIds as string[]) : null
    const savedNames = Array.isArray(d.attendees) ? (d.attendees as string[]) : null

    if (savedIds) {
      const validIds = savedIds.filter((id) => crew.some((w) => w.id === id))
      setSelectedAttendeeIds(validIds)
      restoredCrewKeyRef.current = targetDraft.id
    } else if (savedNames) {
      const nameSet = new Set(savedNames.map((n) => n.trim().toLowerCase()))
      const matchedIds = crew
        .filter((w) => nameSet.has(w.name.trim().toLowerCase()))
        .map((w) => w.id)
      setSelectedAttendeeIds(matchedIds)
      restoredCrewKeyRef.current = targetDraft.id
    }
  }, [targetDraft, crew])

  const hasCompletedWeeklyTalk = Boolean(siteWeeklyRecord.isCompletedThisWeek)

  // Helper to check if a specific topic was the one completed this week
  const isTopicCompletedThisWeek = React.useCallback(
    (topic: ToolboxTopic) => {
      if (!hasCompletedWeeklyTalk || !siteWeeklyRecord.latestSubmission) return false
      const sub = siteWeeklyRecord.latestSubmission as { data?: Record<string, unknown>; title?: string }
      const subData = sub.data || {}
      return (
        subData.topicId === topic.id ||
        subData.topicNumber === topic.number ||
        sub.title?.includes(topic.titleEn) ||
        sub.title?.includes(topic.titleEs)
      )
    },
    [hasCompletedWeeklyTalk, siteWeeklyRecord.latestSubmission]
  )

  // Check if topic was covered today
  const isCoveredToday = React.useCallback((lastCovered?: string) => {
    if (!lastCovered) return false
    const coveredDate = new Date(lastCovered).toDateString()
    const today = new Date().toDateString()
    return coveredDate === today
  }, [])

  // Filter topics dynamically - only show Active topics from dashboard
  const filteredTopics = React.useMemo(() => {
    return topics.filter((topic) => {
      // 1. Must be active from Admin Dashboard
      if (topic.status === "inactive") return false

      const title = language === "es" ? topic.titleEs : topic.titleEn
      const matchesSearch =
        (title && title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (topic.oshaStandard && topic.oshaStandard.toLowerCase().includes(searchQuery.toLowerCase())) ||
        topic.number.toString().includes(searchQuery)

      if (!matchesSearch) return false

      if (filterMode === "recent") {
        return !!topic.lastCovered
      }
      if (filterMode === "recommended") {
        return topic.number <= 6 || topic.number === 8 || topic.number === 26
      }
      return true
    })
  }, [topics, searchQuery, filterMode, language])

  // Real crew assigned to current active jobsite, with fallback to company crew if none explicitly bound to site
  const jobsiteCrew = React.useMemo(() => {
    const siteAssigned = crew.filter((w) => w.jobSiteId === activeJob.id)
    if (siteAssigned.length > 0) return siteAssigned
    // If active job has no workers bound to it yet, return all company workers in crew
    return crew
  }, [crew, activeJob.id])

  const attendingCrew = React.useMemo(() => {
    return jobsiteCrew.filter((w) => selectedAttendeeIds.includes(w.id))
  }, [jobsiteCrew, selectedAttendeeIds])

  const toggleAttendee = (workerId: string) => {
    setSelectedAttendeeIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId]
    )
  }

  // Select all or deselect all assigned workers
  const handleToggleSelectAll = () => {
    if (jobsiteCrew.length === 0) return
    const allAssignedSelected = jobsiteCrew.every((w) => selectedAttendeeIds.includes(w.id))
    setSelectedAttendeeIds(allAssignedSelected ? [] : jobsiteCrew.map((w) => w.id))
  }

  const handleVoiceAddAttendees = () => {
    openVoiceModal(
      language === "es"
        ? "Notas y Preguntas de la Reunión"
        : "Meeting Discussion Notes / Questions Raised",
      (transcript, audioUri, duration) => {
        if (audioUri) {
          setNotesAudioUri(audioUri)
          setNotesAudioDuration(duration)
          showToast(
            language === "es" ? "Nota de voz adjunta" : "Voice Note Attached",
            language === "es" ? "Audio de la reunión adjunto." : "Meeting voice recording attached.",
            "success"
          )
          return
        }
        const clean = transcript.trim()
        if (!clean) return
        setCustomNotes((prev) => (prev.trim() ? `${prev.trim()}\n${clean}` : clean))
      }
    )
  }

  const handleSaveDraft = async () => {
    if (!selectedTopic) return
    setIsSubmitting(true)
    const exactTimestamp = new Date().toISOString()
    const savedDraft = await addSubmission(
      {
        ...(resumedDraftId ? { id: resumedDraftId } : {}),
        moduleType: "toolbox_talk",
        title: `Draft Toolbox Talk: ${language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}`,
        data: {
          topicId: selectedTopic.id,
          topicNumber: selectedTopic.number,
          topicTitle: language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn,
          attendees: attendingCrew.map((c) => c.name),
          attendeeIds: attendingCrew.map((c) => c.id),
          notes: customNotes,
          activeTab,
          timestampLogged: exactTimestamp,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      } as any,
      true
    )
    setResumedDraftId(savedDraft.id)
    setIsSubmitting(false)
    navigate("/?tab=home")
  }

  const handleCompleteAndSend = async () => {
    if (!selectedTopic) return
    const notesErr = customNotes.trim()
      ? validateDescriptiveText(
          customNotes,
          language === "es" ? "las notas de discusión" : "Discussion Notes",
          language === "es" ? "es" : "en",
          3,
          false
        )
      : null
    if (notesErr) {
      showToast(
        language === "es" ? "Notas Inválidas" : "Invalid Discussion Notes",
        notesErr,
        "warning"
      )
      return
    }
    setIsSubmitting(true)

    try {
      // 1. Generate exact ISO timestamp and formatted display date
      const recordedTimestamp = new Date()
      const formattedTimestamp = recordedTimestamp.toLocaleString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })

      // 2. Create the Submission object first
      const submissionPayload = {
        moduleType: "toolbox_talk" as const,
        title: `Toolbox Talk #${selectedTopic.number}: ${language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}`,
        data: {
          topicId: selectedTopic.id,
          topicNumber: selectedTopic.number,
          topicTitle: language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn,
          oshaStandard: selectedTopic.oshaStandard,
          sections: selectedTopic.sections,
          attendees: attendingCrew.map((c) => c.name),
          attendeesCount: attendingCrew.length,
          durationMinutes: selectedTopic.durationMinutes || 15,
          notes: customNotes,
          jobSiteName: activeJob.name,
          jobSiteNumber: activeJob.jobNumber,
          timestampLogged: recordedTimestamp.toISOString(),
          formattedTimestamp,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      }

      // 3. Generate HTML report & upload to Supabase 'toolbox-talks' storage bucket
      let uploadedPdfUrl: string | null = null
      try {
        const dummyRecord: any = {
          id: `talk-${Date.now()}`,
          ...submissionPayload,
          companyName: activeJob.companyName || "Service Safety",
          foremanName: foremanName || "Rohan",
          foremanEmail: bossEmail,
          jobSiteId: activeJob.id,
          jobSiteName: activeJob.name,
          timestamp: formattedTimestamp,
        }

        const reportHtml = generateComplianceReportHTML(dummyRecord, activeJob, signatureData)
        const htmlBlob = new Blob([reportHtml], { type: "text/html" })
        const fileName = `toolbox_talk_${selectedTopic.number}_${activeJob.jobNumber}_${Date.now()}.html`
        uploadedPdfUrl = await toolboxService.uploadTalkDocument(fileName, htmlBlob, "text/html")
        if (uploadedPdfUrl) {
          submissionPayload.data = {
            ...submissionPayload.data,
            documentUrl: uploadedPdfUrl,
          } as any
        }
      } catch (uploadErr) {
        console.warn("[ToolboxTalkModule] Document upload warning:", uploadErr)
      }

      // 4. Record submission in AppContext & Supabase
      const submittedTalk = await addSubmission(submissionPayload, false)

      // Remove completed draft if this talk was resumed from Drafts
      if (resumedDraftId) {
        removeSubmission(resumedDraftId)
        setResumedDraftId(null)
      }

      // 5. Update topic in Supabase as covered today (non-blocking when offline)
      try {
        if (role !== "superintendent" && (typeof navigator === "undefined" || navigator.onLine)) {
          await toolboxService.markTopicCovered(selectedTopic.id, recordedTimestamp.toISOString())
        }
      } catch (topicErr) {
        console.warn("[ToolboxTalkModule] markTopicCovered warning:", topicErr)
      }

      if(role==="superintendent"){
        showToast("Toolbox Talk",submittedTalk.syncStatus==="pending"?"Queued offline":submittedTalk.emailDispatched?"Saved and emailed":"Saved. Delivery unconfirmed.","info")
        navigate("/")
        return
      }
      if (submittedTalk.emailDispatched !== false) {
        showToast(
          "Talk Recorded & Dispatched",
          `Attendance log for ${attendingCrew.length} workers emailed to ${bossEmail}`,
          "success"
        )
        navigate("/?tab=home")
      }
    } catch (err: any) {
      console.error("[ToolboxTalkModule] Submission error:", err)
      showToast("Submission Error", err?.message || "Could not complete submission", "error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Screen Title Banner (Consistent Native Design) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center font-mono font-bold text-[10px] bg-primary text-white px-2.5 py-0.5 rounded-full shadow-2xs whitespace-nowrap shrink-0">
              {topics.length} {language === "es" ? "Temas" : "Topics"}
            </span>
            <span className="text-[11px] text-muted-foreground font-semibold truncate">
              {companyName || (language === "es" ? "Serie Semanal" : "Weekly Series")}
            </span>
          </div>
          <Badge
            variant="outline"
            className="text-[10px] font-bold bg-background/80 border-primary/30 max-w-[170px] truncate shrink-0"
            title={activeJob.trade ? activeJob.trade.split("&")[0].trim() : "Safety"}
          >
            {activeJob.trade ? activeJob.trade.split("&")[0].trim() : "Safety"}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={language === "es" ? "Volver" : "Back"}
            title={language === "es" ? "Volver" : "Back"}
            onClick={() => (selectedTopic ? setSelectedTopic(null) : closeModule())}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-background/90 text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </button>
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
              {language === "es" ? "Pláticas de Seguridad Semanales" : "Weekly Toolbox Safety Talks"}
            </h2>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "15 min de charla semanal con registro de firmas"
                : "15-minute weekly safety talk & crew attendance"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        {/* TOP STATUS ALERT BANNER (Non-blocking weekly completion indicator) */}
        {hasCompletedWeeklyTalk && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="size-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <span className="font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                    {language === "es" ? "Completada Esta Semana" : "Completed This Week"}
                  </span>
                  <span className="text-[10.5px] font-semibold text-emerald-800/80 dark:text-emerald-300/80">
                    {language === "es" ? "Asistencia Abierta" : "Attendance Open Any Day"}
                  </span>
                </div>
                <p className="text-xs font-bold text-foreground">
                  {language === "es"
                    ? "Ya se registró una charla esta semana en esta obra. Puedes abrir cualquier tema o registrar otra asistencia cuando quieras."
                    : "A Toolbox Talk has been logged this week for this jobsite. You can still open any topic and record additional attendance anytime."}
                </p>
              </div>
            </div>

            {siteWeeklyRecord.latestSubmission && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => {
                    const sub = siteWeeklyRecord.latestSubmission as any;
                    const normalized = {
                      ...sub,
                      foremanName: sub.foreman_name || sub.foremanName || foremanName || "Rohan",
                      timestamp: sub.created_at ? new Date(sub.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }) : sub.timestamp,
                      signatureUri: sub.signature_uri || sub.signatureUri || sub.data?.signatureUri || sub.data?.signature,
                    };
                    openReportPrintPreview(normalized, activeJob);
                  }}
                  className="h-8 rounded-xl bg-primary text-white font-bold gap-1.5 text-xs shadow-xs cursor-pointer flex-1"
                >
                  <FileText className="size-3.5" />
                  {language === "es" ? "Ver PDF Firmado" : "View Last Signed PDF"}
                </Button>
              </div>
            )}
          </div>
        )}

        {!selectedTopic ? (
          /* Step 1 & 2: Select Topic (1 of 26) */
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />

                <Input
                  placeholder={
                    language === "es"
                      ? "Buscar tema, número u OSHA..."
                      : "Search topics (e.g. Ladder Safety #17)..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`h-10 text-xs ${searchQuery ? "pl-9 pr-10" : "pl-9"}`}
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${filterMode === "all"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {language === "es" ? `Todos (${topics.length})` : `All (${topics.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recommended")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${filterMode === "recommended"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {language === "es" ? "Recomendados" : "Recommended"}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recent")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${filterMode === "recent"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {language === "es" ? "Recientes" : "Recent"}
                </button>
              </div>
            </div>

            {isLoadingTopics ? (
              <div className="p-8 text-center space-y-2">
                <Loader2 className="size-6 animate-spin mx-auto text-primary" />
                <p className="text-xs text-muted-foreground">Loading topics from safety database...</p>
              </div>
            ) : filteredTopics.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-border text-center space-y-2">
                <p className="text-xs font-semibold text-foreground">No Topics Found</p>
                <p className="text-[11px] text-muted-foreground">Try clearing your search keyword.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTopics.map((topic) => {
                  const title = language === "es" ? topic.titleEs : topic.titleEn

                  return (
                    <div
                      key={topic.id}
                      onClick={() => setSelectedTopic(topic)}
                      className={`group rounded-2xl border p-3 transition-all active:scale-[0.99] shadow-2xs flex items-center justify-between gap-3 cursor-pointer ${isTopicCompletedThisWeek(topic)
                          ? "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/60"
                          : "border-border/70 bg-card hover:border-primary/40 hover:bg-muted/15"
                        }`}
                    >
                      {/* Left: Number Tag & Content */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="size-8 rounded-xl bg-primary/10 text-primary font-mono font-bold text-xs flex items-center justify-center shrink-0">
                          {topic.number < 10 ? `0${topic.number}` : topic.number}
                        </div>

                        <div className="min-w-0 flex-1 overflow-hidden">
                          <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-snug truncate">
                            {title}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground overflow-hidden">
                            <span className="font-mono text-[9px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded truncate max-w-[100px] shrink">
                              {topic.oshaStandard ? topic.oshaStandard.split("(")[0].trim() : "OSHA Standard"}
                            </span>
                            <span className="text-muted-foreground/40 text-[10px] shrink-0">•</span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground shrink-0 whitespace-nowrap">
                              <Clock className="size-3 text-muted-foreground shrink-0" />
                              <span>{topic.durationMinutes || 15} min</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Status Pill & Arrow */}
                      <div className="flex items-center gap-1.5 shrink-0 ml-1">
                        {isTopicCompletedThisWeek(topic) ? (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-md font-mono whitespace-nowrap flex items-center gap-1 shadow-2xs">
                            <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                            Completed
                          </span>
                        ) : isCoveredToday(topic.lastCovered) ? (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md font-mono whitespace-nowrap">
                            Covered
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md whitespace-nowrap">
                            Ready
                          </span>
                        )}
                        <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0" />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          /* Step 2, 3, 4, 5: Topic Content + Roster + Signature */
          <div className="space-y-4 animate-in slide-in-from-right duration-200">
            {/* Selected Topic Banner */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-card p-3.5 shadow-2xs space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center font-mono font-bold text-[10px] bg-primary text-white px-2 py-0.5 rounded-full shadow-2xs">
                      Topic #{selectedTopic.number}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground font-semibold px-2 py-0.5 rounded-md bg-background/80 border border-border/60">
                      #{selectedTopic.number} • {selectedTopic.wordCount ? `~${selectedTopic.wordCount} ${language === "es" ? "palabras" : "words"}` : `${topics.length} ${language === "es" ? "temas" : "topics"}`}
                    </span>
                    {selectedTopic.oshaStandard && (
                      <span className="text-[10.5px] font-mono text-muted-foreground font-medium truncate">
                        {selectedTopic.oshaStandard}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-foreground leading-snug">
                    {language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}
                  </h3>
                </div>

                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setSelectedTopic(null)}
                  className="text-xs h-7 px-2.5 rounded-xl text-primary border-primary/30 hover:bg-primary/10 font-bold shrink-0 cursor-pointer"
                >
                  Change
                </Button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/50 pt-2 flex-wrap gap-1">
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5 text-primary" />
                  Today: {new Date().toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                </span>
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Clock className="size-3.5 text-primary" />
                  {selectedTopic.durationMinutes || 15}-Min Safety Briefing
                </span>
              </div>
            </div>

            {/* Advisory Weekly Notice (Non-blocking — attendance remains open) */}
            {isTopicCompletedThisWeek(selectedTopic) && siteWeeklyRecord.latestSubmission && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="size-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="size-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-foreground">
                      {language === "es" ? "Tema Completado Esta Semana" : "Covered Earlier This Week"}
                    </div>
                    <div className="text-[11px] text-muted-foreground leading-relaxed">
                      {language === "es"
                        ? "Puedes ver el PDF anterior o registrar una nueva lista de asistencia para hoy."
                        : "You can view the previous signed PDF or record a new attendance session anytime."}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => openReportPrintPreview(siteWeeklyRecord.latestSubmission as any, activeJob)}
                  className="h-8.5 px-3 rounded-xl bg-primary text-white text-xs font-bold gap-1.5 shrink-0 cursor-pointer shadow-xs self-start sm:self-auto"
                >
                  <FileText className="size-3.5" />
                  <span>{language === "es" ? "Ver PDF" : "View Last PDF"}</span>
                </Button>
              </div>
            )}

            {/* Step Navigation Tabs */}
            <div className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab("details")}
                className={`py-1.5 rounded-lg text-center transition-all ${activeTab === "details"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                1. Agenda & Points
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("attendance")}
                className={`py-1.5 rounded-lg text-center transition-all ${activeTab === "attendance"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                2. Crew Roster ({attendingCrew.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sign")}
                className={`py-1.5 rounded-lg text-center transition-all ${activeTab === "sign"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                3. Sign &amp; Dispatch
              </button>
            </div>

            {/* TAB 1: Agenda & Discussion Points */}
            {activeTab === "details" && (
              <div className="space-y-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2 text-primary">
                      <BookOpen className="size-4" />
                      {language === "es" ? "Puntos Clave para la Reunión" : "Ordered Meeting Agenda & Topics"}
                    </CardTitle>
                    <CardDescription>
                      {language === "es"
                        ? "Lea y discuta los siguientes puntos con todos los trabajadores presentes:"
                        : "Read and discuss the following points with the entire crew:"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3.5 pt-0">
                    {(language === "es" ? selectedTopic.overviewEs || selectedTopic.overviewEn : selectedTopic.overviewEn) && (
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-foreground">
                        {language === "es" ? selectedTopic.overviewEs || selectedTopic.overviewEn : selectedTopic.overviewEn}
                      </div>
                    )}

                    {selectedTopic.sections && selectedTopic.sections.length > 0 && (
                      <div className="space-y-2.5">
                        {selectedTopic.sections.map((section, secIdx) => {
                          const secHeading = language === "es" ? section.headingEs || section.heading : section.heading
                          const secSummary = language === "es" ? section.summaryEs || section.summary : section.summary
                          const secBullets =
                            language === "es" && section.bulletsEs && section.bulletsEs.length > 0
                              ? section.bulletsEs
                              : section.bullets

                          return (
                            <div
                              key={secIdx}
                              className="rounded-xl border border-border/70 bg-muted/25 p-3 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <span className="size-5 rounded-md bg-primary/15 text-primary font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                                  {secIdx + 1}
                                </span>
                                <h5 className="text-xs font-extrabold text-foreground leading-snug">
                                  {secHeading}
                                </h5>
                              </div>

                              {secSummary && (
                                <p className="text-[11.5px] text-muted-foreground leading-relaxed">
                                  {secSummary}
                                </p>
                              )}

                              {secBullets.length > 0 && (
                                <ul className="space-y-1.5 pl-1">
                                  {secBullets.map((bullet, bIdx) => (
                                    <li
                                      key={bIdx}
                                      className="flex items-start gap-2 text-xs leading-relaxed text-foreground"
                                    >
                                      <span className="mt-1.5 size-1.5 rounded-full bg-primary shrink-0" />
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {selectedTopic.keyHazards && selectedTopic.keyHazards.length > 0 && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
                        <span className="font-bold flex items-center gap-1 text-amber-700 dark:text-amber-400">
                          <AlertCircle className="size-3.5" />
                          Key Hazards Identified:
                        </span>
                        <ul className="list-disc list-inside space-y-1 text-[11px] opacity-90 pl-1">
                          {selectedTopic.keyHazards.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(!selectedTopic.sections || selectedTopic.sections.length === 0 || selectedTopic.discussionPoints.length > 0) && (
                      <div className="space-y-2 pt-1">
                        <h5 className="text-xs font-bold text-foreground">
                          {language === "es" ? "Puntos de Discusión:" : "Discussion Points:"}
                        </h5>
                        {selectedTopic.discussionPoints && selectedTopic.discussionPoints.length > 0 ? (
                          selectedTopic.discussionPoints.map((point, index) => (
                            <div
                              key={index}
                              className="p-2.5 rounded-xl border border-border/60 bg-muted/30 text-xs leading-relaxed text-foreground flex items-start gap-2"
                            >
                              <span className="mt-1.5 size-1.5 rounded-full bg-primary shrink-0" />
                              <span>{point}</span>
                            </div>
                          ))
                        ) : (
                          !selectedTopic.sections?.length && (
                            <p className="text-xs text-muted-foreground">
                              {language === "es"
                                ? "Revisión general de mitigación de riesgos y seguridad en obra."
                                : "General site hazard mitigation and equipment safety review."}
                            </p>
                          )
                        )}
                      </div>
                    )}

                    {selectedTopic.recommendedActionItems && selectedTopic.recommendedActionItems.length > 0 && (
                      <div className="pt-1">
                        <h5 className="text-xs font-bold text-foreground mb-1.5">
                          Immediate Action Items for Today:
                        </h5>
                        <div className="space-y-1.5">
                          {selectedTopic.recommendedActionItems.map((action, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2 text-xs text-muted-foreground bg-background p-2 rounded-lg border border-border/50"
                            >
                              <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                              <span>{action}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Button
                  onClick={() => setActiveTab("attendance")}
                  className="w-full text-xs font-bold gap-2"
                >
                  Proceed to Crew Attendance Roster <ChevronRight className="size-3.5" />
                </Button>
              </div>
            )}

            {/* TAB 2: Attendance Crew Roster */}
            {activeTab === "attendance" && (
              <div className="space-y-3">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="size-4 text-primary" />
                        <CardTitle className="text-sm">
                          {t.crewToday} ({attendingCrew.length} / {jobsiteCrew.length} Present)
                        </CardTitle>
                      </div>

                      {jobsiteCrew.length > 0 && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={handleToggleSelectAll}
                          className="text-[11px] h-7 bg-primary/5 text-primary border-primary/30"
                        >
                          {jobsiteCrew.every((w) => selectedAttendeeIds.includes(w.id))
                            ? "Deselect All"
                            : `Select All (${jobsiteCrew.length})`}
                        </Button>
                      )}
                    </div>
                    <CardDescription>
                      {language === "es"
                        ? "Marque los trabajadores que asistieron a la reunión de seguridad:"
                        : "Check off workers who participated in this safety meeting:"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5 pt-0">
                    {jobsiteCrew.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-dashed border-border/80 bg-muted/20 text-center space-y-2.5">
                        <div className="mx-auto flex size-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                          <Users className="size-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">No Crew Assigned to #{activeJob.jobNumber}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            The Boss has not assigned workers to this site yet. You can add a crew member below.
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={role === "superintendent"} onClick={() => setShowAddWorkerModal(true)}
                          className="text-xs gap-1 border-primary/40 text-primary mt-1"
                        >
                          <UserPlus className="size-3.5" />
                          + Add Crew Member
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {jobsiteCrew.map((worker) => {
                          const isAttending = selectedAttendeeIds.includes(worker.id)
                          return (
                            <div
                              key={worker.id}
                              onClick={() => toggleAttendee(worker.id)}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${isAttending
                                  ? "border-primary bg-primary/5 shadow-xs"
                                  : "border-border/60 bg-muted/20 opacity-60 hover:opacity-100"
                                }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isAttending ? (
                                  <CheckSquare className="size-4 text-primary shrink-0" />
                                ) : (
                                  <Square className="size-4 text-muted-foreground shrink-0" />
                                )}
                                <div className="truncate">
                                  <p className="text-xs font-semibold text-foreground truncate">
                                    {worker.name}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground truncate">
                                    {worker.role}
                                  </p>
                                </div>
                              </div>

                              {isAttending && (
                                <Badge variant="success" className="text-[9px] h-4 px-1.5">
                                  Present
                                </Badge>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={role === "superintendent"} onClick={() => setShowAddWorkerModal(true)}
                        className="flex-1 text-xs h-8.5 rounded-xl gap-1.5 font-semibold"
                      >
                        <UserPlus className="size-3.5" />
                        + {t.addWorker}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleVoiceAddAttendees}
                        className="flex-1 text-xs h-8.5 rounded-xl gap-1.5 text-primary border-primary/30 font-semibold bg-primary/5 hover:bg-primary/10"
                      >
                        <Mic className="size-3.5" />
                        {language === "es" ? "Dictar por Voz" : "Voice Attendee"}
                      </Button>
                    </div>

                    <div className="pt-2">
                      <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                        Meeting Discussion Notes / Questions Raised:
                      </label>
                      {(() => {
                        const notesInlineErr = customNotes.trim()
                          ? validateDescriptiveText(
                              customNotes,
                              language === "es" ? "las notas de discusión" : "Discussion Notes",
                              language === "es" ? "es" : "en",
                              3,
                              false
                            )
                          : null
                        return (
                          <>
                            <Textarea
                              rows={3}
                              maxLength={600}
                              placeholder="e.g., Crew discussed correct 4:1 ladder lean ratio and tying off tops."
                              value={customNotes}
                              aria-invalid={Boolean(notesInlineErr)}
                              onChange={(e) => setCustomNotes(e.target.value)}
                              className={`text-xs rounded-xl ${notesInlineErr ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                            />
                            {notesInlineErr && (
                              <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                                {notesInlineErr}
                              </p>
                            )}
                          </>
                        )
                      })()}
                      {notesAudioUri && (
                        <div className="pt-2">
                          <VoiceAudioPlayer
                            audioUri={notesAudioUri}
                            duration={notesAudioDuration}
                            label={language === "es" ? "Nota de Voz de la Reunión" : "Meeting Voice Note"}
                            onRemove={() => {
                              setNotesAudioUri("")
                              setNotesAudioDuration(undefined)
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setActiveTab("details")}
                    className="flex-1 text-xs"
                  >
                    Back to Agenda
                  </Button>
                  <Button
                    onClick={() => setActiveTab("sign")}
                    disabled={jobsiteCrew.length > 0 && attendingCrew.length === 0}
                    className="flex-1 text-[11px] font-bold gap-1.5 h-9 rounded-xl"
                  >
                    <span>Proceed to Sign</span>
                    <ChevronRight className="size-3" />
                  </Button>
                </div>
              </div>
            )}

            {/* TAB 3: Sign, Record Timestamp & Dispatch to Boss */}
            {activeTab === "sign" && (
              <div className="space-y-3">
                <Card>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h5 className="text-xs font-bold text-foreground">
                              Sign & Record Talk (Logs Timestamp)
                            </h5>
                            <p className="text-[11px] text-muted-foreground">
                              I attest that I conducted this safety meeting on {activeJob.name} with the marked crew.
                            </p>
                          </div>
                          <InvisibleAIPill label="Timestamped" confidence="100%" />
                        </div>

                        {/* Exact Timestamp preview */}
                        <div className="p-2.5 rounded-xl bg-muted/40 border border-border text-xs flex items-center justify-between font-mono">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Clock className="size-3.5 text-primary" /> Audit Time:
                          </span>
                          <span className="font-semibold text-foreground">
                            {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
                          </span>
                        </div>

                        <SignaturePad
                          onSave={setSignatureData}
                          initialValue={signatureData}
                          foremanName={foremanName}
                        />
                      </CardContent>
                    </Card>

                    {/* Dispatch Details Card */}
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-1">
                      <span className="font-bold text-primary flex items-center gap-1.5">
                        <Send className="size-3.5" /> Email Attendance Log & Minutes to Boss:
                      </span>
                      <p className="text-muted-foreground text-[11px]">
                        Recipient: <span className="font-semibold text-foreground font-mono">{bossEmail}</span>
                      </p>
                      <p className="text-muted-foreground text-[10.5px]">
                        PDF document will be saved into the <span className="font-mono font-bold text-foreground">toolbox-talks</span> cloud bucket and archived for OSHA audit.
                      </p>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSaveDraft}
                        disabled={isSubmitting}
                        className="flex-1 text-xs gap-1.5"
                      >
                        <Save className="size-3.5" />
                        {t.saveDraft}
                      </Button>
                      <Button
                        type="button"
                        onClick={handleCompleteAndSend}
                        disabled={isSubmitting || !signatureData}
                        className="flex-1 text-xs gap-1.5 font-bold shadow-md bg-primary text-white"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Dispatching...
                          </>
                        ) : (
                          <>
                            <Send className="size-3.5" />
                            Complete & Email Boss
                          </>
                        )}
                      </Button>
                    </div>
              </div>
            )}
          </div>
        )}
      </div>


      {/* Modal to Add Crew Member directly to active site */}
      {showAddWorkerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl space-y-3">
            <h4 className="text-sm font-bold text-foreground">Add Worker to Active Site Crew</h4>
            <div className="space-y-2">
              <div>
                <label className="text-xs text-muted-foreground">Full Name:</label>
                <Input
                  placeholder="e.g. Manuel Garcia"
                  value={newWorkerName}
                  onChange={(e) => setNewWorkerName(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Trade / Role:</label>
                <Input
                  placeholder="e.g. Journeyman Concrete Finisher"
                  value={newWorkerRole}
                  onChange={(e) => setNewWorkerRole(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowAddWorkerModal(false)} className="flex-1 text-xs">
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (newWorkerName.trim()) {
                    addWorkerToCrew(newWorkerName.trim(), newWorkerRole || "Craft Laborer", "(555) 019-2819", undefined, null, activeJob.id, true)
                    setNewWorkerName("")
                    setNewWorkerRole("")
                    setShowAddWorkerModal(false)
                  }
                }}
                disabled={!newWorkerName.trim()}
                className="flex-1 text-xs font-bold"
              >
                Add to Roster
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
