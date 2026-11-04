import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { toolboxService } from "@/services"
import type { ToolboxTopic } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import { generateComplianceReportHTML, openReportPrintPreview } from "@/lib/pdfGenerator"
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Users,
  Mic,
  QrCode,
  Clock,
  Send,
  Save,
  ChevronRight,
  Search,
  CheckSquare,
  Square,
  AlertCircle,
  Loader2,
  Check,
  UserPlus,
  Lock,
  CalendarCheck2,
  FileText,
  ExternalLink,
} from "lucide-react"

export function ToolboxTalkModule() {
  const navigate = useNavigate()
  const {
    closeModule,
    activeJob,
    crew,
    activeCrewIds,
    toggleWorkerActive,
    addWorkerToCrew,
    openVoiceModal,
    addSubmission,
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
  const [activeTab, setActiveTab] = React.useState<"details" | "attendance" | "sign">("details")
  // Weekly Schedule & Site Lock State
  const [scheduleConfig, setScheduleConfig] = React.useState<{
    scheduleDay: string
    enforceDayOfWeek: boolean
    oneTalkPerWeek: boolean
  }>({
    scheduleDay: "Friday",
    enforceDayOfWeek: true,
    oneTalkPerWeek: true,
  })
  const [siteWeeklyRecord, setSiteWeeklyRecord] = React.useState<{
    isCompletedThisWeek: boolean
    latestSubmission?: any
  }>({ isCompletedThisWeek: false })
  const [isLoadingLockStatus, setIsLoadingLockStatus] = React.useState(true)


  // 1. Fetch live topics from Supabase
  React.useEffect(() => {
    let mounted = true
    async function loadTopics() {
      setIsLoadingTopics(true)
      const data = await toolboxService.fetchTopics()
      if (mounted) {
        setTopics(data)
        setIsLoadingTopics(false)
      }
    }
    loadTopics()
    return () => {
      mounted = false
    }
  }, [])
  // 1b. Fetch Schedule & Verify Site Weekly Submission Status
  React.useEffect(() => {
    let mounted = true
    async function verifyWeeklyLock() {
      setIsLoadingLockStatus(true)
      try {
        const [config, checkResult] = await Promise.all([
          toolboxService.fetchScheduleConfig(),
          toolboxService.checkSiteWeeklySubmission(activeJob.id),
        ])
        if (mounted) {
          setScheduleConfig(config)
          setSiteWeeklyRecord(checkResult)
        }
      } catch (err) {
        console.warn("[ToolboxTalkModule] Error checking weekly lock:", err)
      } finally {
        if (mounted) setIsLoadingLockStatus(false)
      }
    }
    verifyWeeklyLock()
    return () => {
      mounted = false
    }
  }, [activeJob.id])



  // Check if today matches the admin scheduled day
  const isScheduledDayToday = React.useMemo(() => {
    if (!scheduleConfig.scheduleDay || scheduleConfig.scheduleDay === "Any") return true
    const currentDayName = new Date().toLocaleDateString("en-US", { weekday: "long" })
    return currentDayName.toLowerCase() === scheduleConfig.scheduleDay.toLowerCase()
  }, [scheduleConfig.scheduleDay])

  const isLockedForSite = Boolean(
    scheduleConfig.oneTalkPerWeek && siteWeeklyRecord.isCompletedThisWeek
  )

  const isLockedForDay = Boolean(
    scheduleConfig.enforceDayOfWeek && !isScheduledDayToday && !isLockedForSite
  )


  // Helper to check if a specific topic was the one completed this week
  const isTopicCompletedThisWeek = React.useCallback(
    (topic: ToolboxTopic) => {
      if (!isLockedForSite || !siteWeeklyRecord.latestSubmission) return false
      const subData = siteWeeklyRecord.latestSubmission.data || {}
      return (
        subData.topicId === topic.id ||
        subData.topicNumber === topic.number ||
        siteWeeklyRecord.latestSubmission.title?.includes(topic.titleEn) ||
        siteWeeklyRecord.latestSubmission.title?.includes(topic.titleEs)
      )
    },
    [isLockedForSite, siteWeeklyRecord.latestSubmission]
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
    return jobsiteCrew.filter((w) => activeCrewIds.includes(w.id))
  }, [jobsiteCrew, activeCrewIds])

  // Select all or deselect all assigned workers
  const handleToggleSelectAll = () => {
    if (jobsiteCrew.length === 0) return
    const allAssignedSelected = jobsiteCrew.every((w) => activeCrewIds.includes(w.id))

    jobsiteCrew.forEach((w) => {
      const isCurrentlySelected = activeCrewIds.includes(w.id)
      if (allAssignedSelected && isCurrentlySelected) {
        toggleWorkerActive(w.id)
      } else if (!allAssignedSelected && !isCurrentlySelected) {
        toggleWorkerActive(w.id)
      }
    })
  }

  const handleVoiceAddAttendees = () => {
    openVoiceModal("Toolbox Talk Attendees", (transcript) => {
      setCustomNotes((prev) => (prev ? `${prev}\nCrew notes: ${transcript}` : `Crew notes: ${transcript}`))
    })
  }

  const handleSaveDraft = async () => {
    if (!selectedTopic) return
    setIsSubmitting(true)
    const exactTimestamp = new Date().toISOString()
    await addSubmission(
      {
        moduleType: "toolbox_talk",
        title: `Draft Toolbox Talk: ${language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}`,
        data: {
          topicId: selectedTopic.id,
          topicNumber: selectedTopic.number,
          topicTitle: language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn,
          attendees: attendingCrew.map((c) => c.name),
          notes: customNotes,
          timestampLogged: exactTimestamp,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      true
    )
    setIsSubmitting(false)
    navigate("/?tab=home")
  }

  const handleCompleteAndSend = async () => {
    if (!selectedTopic) return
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
      await addSubmission(submissionPayload, false)

      // 5. Update topic in Supabase as covered today
      await toolboxService.markTopicCovered(selectedTopic.id, recordedTimestamp.toISOString())

      showToast(
        "Talk Recorded & Dispatched",
        `Attendance log for ${attendingCrew.length} workers emailed to ${bossEmail}`,
        "success"
      )
      navigate("/?tab=home")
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
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center font-mono font-bold text-[10px] bg-primary text-white px-2 py-0.5 rounded-full shadow-2xs">
                1 of {topics.length || 26}
              </span>
              <span className="text-[11px] text-muted-foreground font-semibold">
                Weekly Series
              </span>
            </div>
            <h2 className="text-sm font-black text-foreground tracking-tight leading-snug truncate">
              {language === "es" ? "Pláticas de Seguridad Semanales" : "Weekly Toolbox Safety Talks"}
            </h2>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed mt-0.5 truncate">
              {language === "es"
                ? "15 min de charla semanal con registro de firmas"
                : "15-minute weekly safety talk & crew attendance"}
            </p>
          </div>
          <Badge variant="outline" className="text-[10px] font-bold bg-background/80 shrink-0 border-primary/30">
            {activeJob.trade ? activeJob.trade.split("&")[0].trim() : "Safety"}
          </Badge>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        {/* TOP STATUS ALERT BANNER (If Locked for Site or Day, show banner above topics) */}
        {isLockedForSite && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="size-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">
                    Completed for this Week
                  </span>
                  <span className="text-[10.5px] font-semibold text-muted-foreground">
                    1-Per-Week Lock
                  </span>
                </div>
                <p className="text-xs font-bold text-foreground">
                  Toolbox Talk completed for this site. Topics are locked in view-only mode until next week.
                </p>
              </div>
            </div>

            {siteWeeklyRecord.latestSubmission && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => {
                  const sub = siteWeeklyRecord.latestSubmission;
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
                  View Signed PDF
                </Button>
              </div>
            )}
          </div>
        )}

        {isLockedForDay && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-3">
            <div className="size-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Lock className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-foreground">
                Scheduled for {scheduleConfig.scheduleDay}s Only
              </div>
              <div className="text-[11px] text-muted-foreground">
                Topics are locked for attendance until {scheduleConfig.scheduleDay}.
              </div>
            </div>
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
                  className="pl-9 h-10 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${
                    filterMode === "all"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "es" ? `Todos (${topics.length})` : `All (${topics.length || 26})`}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recommended")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${
                    filterMode === "recommended"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "es" ? "Recomendados" : "Recommended"}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recent")}
                  className={`py-1.5 rounded-lg text-center transition-all truncate ${
                    filterMode === "recent"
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
                      onClick={() => {
                        const isCompleted = isTopicCompletedThisWeek(topic);
                        const isLocked = isLockedForSite || isLockedForDay;

                        // Agar completed topic hai -> Details & Signed PDF open karne do
                        if (isCompleted) {
                          setSelectedTopic(topic);
                          return;
                        }

                        // Agar locked hai (dusra topic) -> Open mat hone do, toast alert dikhao
                        if (isLocked) {
                          showToast(
                            "Topic Locked",
                            isLockedForSite
                              ? "A safety talk has already been completed for this jobsite this week."
                              : `Toolbox Talks are scheduled for ${scheduleConfig.scheduleDay}s only.`,
                            "warning"
                          );
                          return;
                        }

                        setSelectedTopic(topic);
                      }}
                      className={`group rounded-2xl border p-3 transition-all active:scale-[0.99] shadow-2xs flex items-center justify-between gap-3 ${
                        isTopicCompletedThisWeek(topic)
                          ? "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/60 cursor-pointer"
                          : isLockedForSite || isLockedForDay
                          ? "border-border/60 bg-muted/20 opacity-70 cursor-not-allowed"
                          : "border-border/70 bg-card hover:border-primary/40 hover:bg-muted/15 cursor-pointer"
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
                        ) : isLockedForSite || isLockedForDay ? (
                          <span className="text-[10px] font-semibold text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-md flex items-center gap-1 whitespace-nowrap">
                            <Lock className="size-2.5 text-muted-foreground" />
                            Locked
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
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="default" className="text-[10px]">
                      Topic #{selectedTopic.number} (1 of {topics.length || 26})
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">
                      {selectedTopic.oshaStandard}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground leading-snug">
                    {language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}
                  </h3>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setSelectedTopic(null)}
                  className="text-xs text-primary"
                >
                  Change
                </Button>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-2.5">
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5 text-primary" />
                  Today: {new Date().toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Clock className="size-3.5 text-primary" />
                  {selectedTopic.durationMinutes || 15}-Minute Safety Briefing
                </span>
              </div>
            </div>

            {/* If Locked, show clear Read-Only Banner */}
            {isLockedForSite && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-foreground">
                      {isTopicCompletedThisWeek(selectedTopic)
                        ? "Certified Topic for this Week"
                        : "Weekly Briefing Completed (Read-Only Mode)"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Attendance is locked to prevent duplicate submissions. You can read talking points or view signed PDF.
                    </div>
                  </div>
                </div>
                {siteWeeklyRecord.latestSubmission && (
                  <Button
                    size="xs"
                    onClick={() => openReportPrintPreview(siteWeeklyRecord.latestSubmission, activeJob)}
                    className="h-8 rounded-xl bg-primary text-white text-[11px] font-bold gap-1 shrink-0 cursor-pointer shadow-xs"
                  >
                    <FileText className="size-3" />
                    View Signed PDF
                  </Button>
                )}
              </div>
            )}

            {/* Step Navigation Tabs */}
            <div className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab("details")}
                className={`py-1.5 rounded-lg text-center transition-all ${
                  activeTab === "details"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                1. Agenda & Points
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("attendance")}
                className={`py-1.5 rounded-lg text-center transition-all ${
                  activeTab === "attendance"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                2. Crew Roster ({attendingCrew.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("sign")}
                className={`py-1.5 rounded-lg text-center transition-all ${
                  activeTab === "sign"
                    ? "bg-background text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isLockedForSite ? "3. Certified PDF" : "3. Sign & Dispatch"}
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
                  <CardContent className="space-y-3 pt-0">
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

                    <div className="space-y-2 pt-1">
                      <h5 className="text-xs font-bold text-foreground">Discussion Points:</h5>
                      {selectedTopic.discussionPoints && selectedTopic.discussionPoints.length > 0 ? (
                        selectedTopic.discussionPoints.map((point, index) => (
                          <div
                            key={index}
                            className="p-2.5 rounded-xl border border-border/60 bg-muted/30 text-xs leading-relaxed text-foreground"
                          >
                            {point}
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">General site hazard mitigation and equipment safety review.</p>
                      )}
                    </div>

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

                      {!isLockedForSite && jobsiteCrew.length > 0 && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={handleToggleSelectAll}
                          className="text-[11px] h-7 bg-primary/5 text-primary border-primary/30"
                        >
                          {jobsiteCrew.every((w) => activeCrewIds.includes(w.id))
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
                          onClick={() => setShowAddWorkerModal(true)}
                          className="text-xs gap-1 border-primary/40 text-primary mt-1"
                        >
                          <UserPlus className="size-3.5" />
                          + Add Crew Member
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {jobsiteCrew.map((worker) => {
                          const isAttending = activeCrewIds.includes(worker.id)
                          return (
                            <div
                              key={worker.id}
                              onClick={() => { if (!isLockedForSite) toggleWorkerActive(worker.id); }}
                              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isAttending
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

                    {!isLockedForSite ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => setShowAddWorkerModal(true)}
                            className="text-xs gap-1"
                          >
                            <UserPlus className="size-3" />
                            + {t.addWorker}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={handleVoiceAddAttendees}
                            className="text-xs gap-1 text-primary border-primary/30"
                          >
                            <Mic className="size-3" />
                            {language === "es" ? "Dictar por Voz" : "Voice Attendee"}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() => setShowQRModal(true)}
                            className="text-xs gap-1 ml-auto"
                          >
                            <QrCode className="size-3.5" />
                            {language === "es" ? "Código QR" : "QR Crew Sign-In"}
                          </Button>
                        </div>

                        <div className="pt-2">
                          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                            Meeting Discussion Notes / Questions Raised:
                          </label>
                          <Input
                            placeholder="e.g., Crew discussed correct 4:1 ladder lean ratio and tying off tops."
                            value={customNotes}
                            onChange={(e) => setCustomNotes(e.target.value)}
                            className="text-xs"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center justify-between">
                        <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                          ✓ Attendance verified & submitted for Cal/OSHA log
                        </span>
                        <Badge variant="outline" className="border-emerald-500 text-emerald-600 text-[10px]">
                          Locked
                        </Badge>
                      </div>
                    )}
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
                    className="flex-1 text-xs font-bold gap-2"
                  >
                    {isLockedForSite ? "View Signed Certification" : "Proceed to Sign"} <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}

            {/* TAB 3: Sign, Record Timestamp & Dispatch to Boss */}
            {activeTab === "sign" && (
              <div className="space-y-3">
                {isLockedForSite ? (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-4">
                    <div className="size-12 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                      <Check className="size-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">
                        Toolbox Talk Completed & Certified
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                        Attendance for {activeJob.name} is securely locked. The official signature and crew log have been certified under Cal/OSHA standards.
                      </p>
                    </div>

                    {siteWeeklyRecord.latestSubmission && (
                      <div className="pt-2">
                        <Button
                          size="lg"
                          onClick={() => {
                            const sub = siteWeeklyRecord.latestSubmission;
                            const normalized = {
                              ...sub,
                              foremanName: sub.foreman_name || sub.foremanName || foremanName || "Rohan",
                              timestamp: sub.created_at ? new Date(sub.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }) : sub.timestamp,
                              signatureUri: sub.signature_uri || sub.signatureUri || sub.data?.signatureUri || sub.data?.signature,
                            };
                            openReportPrintPreview(normalized, activeJob);
                          }}
                          className="w-full h-11 rounded-2xl bg-primary text-white font-bold text-sm gap-2 shadow-md cursor-pointer"
                        >
                          <FileText className="size-4" />
                          View / Print Signed Compliance PDF
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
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

                        <SignaturePad onSave={setSignatureData} />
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
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* QR Code Modal for Self-service Crew Sign-in */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-4 rounded-2xl bg-white shadow-md">
                <div className="size-48 bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-between">
                  <div className="w-full flex justify-between">
                    <div className="size-10 border-4 border-white bg-black rounded" />
                    <div className="size-10 border-4 border-white bg-black rounded" />
                  </div>
                  <div className="text-[10px] font-mono font-bold text-white text-center">
                    SCAN TO SIGN
                    <br />
                    TALK #{selectedTopic?.number || "17"}
                  </div>
                  <div className="w-full flex justify-between">
                    <div className="size-10 border-4 border-white bg-black rounded" />
                    <div className="size-6 bg-primary rounded-full animate-pulse" />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-foreground">
                Crew Self-Service QR Sign-In
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Workers can scan this QR code on their own mobile devices, confirm their name, and digitally sign.
              </p>
            </div>

            <Button onClick={() => setShowQRModal(false)} className="w-full">
              Done / Return
            </Button>
          </div>
        </div>
      )}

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
