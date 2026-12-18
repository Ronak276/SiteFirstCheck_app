import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_TOOLBOX_TOPICS } from "@/data/mockData"
import type { ToolboxTopic } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { VoiceAudioPlayer } from "@/components/common/VoiceAudioPlayer"
import {
  BookOpen,
  Calendar,
  Clock,
  Send,
  Save,
  Search,
  CheckCircle2,
  Users,
  Mic,
  QrCode,
  CheckSquare,
  Square,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  FileText,
  Download,
  Building2,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Filter,
  MapPin,
} from "lucide-react"

export function TalksView() {
  const {
    role,
    activeJob,
    jobsites,
    crew,
    activeCrewIds,
    toggleWorkerActive,
    repeatLastCrew,
    addWorkerToCrew,
    openVoiceModal,
    addSubmission,
    submissions,
    foremanName,
    bossEmail,
    language,
    t,
    showToast,
  } = useApp()

  const isBoss = role === "boss"
  const isEs = language === "es"
  const [selectedSiteFilter, setSelectedSiteFilter] = React.useState<string>("all")
  const [expandedLogId, setExpandedLogId] = React.useState<string | null>(null)

  const [activeTopic, setActiveTopic] = React.useState<ToolboxTopic | null>(MOCK_TOOLBOX_TOPICS[2] || MOCK_TOOLBOX_TOPICS[0]) // Default #14 Silica Dust
  const [talkTab, setTalkTab] = React.useState<"guide" | "attendance">("guide")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [customNotes, setCustomNotes] = React.useState("")
  const [voiceAudioUri, setVoiceAudioUri] = React.useState("")
  const [voiceAudioDuration, setVoiceAudioDuration] = React.useState<number | undefined>(undefined)
  const [showQRModal, setShowQRModal] = React.useState(false)
  const [showAllPool, setShowAllPool] = React.useState(false)
  const [isQuickAddOpen, setIsQuickAddOpen] = React.useState(false)
  const [quickName, setQuickName] = React.useState("")
  const [quickRole, setQuickRole] = React.useState("Craft Laborer")

  // Filter crew: show workers explicitly assigned to this active jobsite
  const siteCrew = React.useMemo(() => {
    return crew.filter((w) => w.jobSiteId === activeJob.id)
  }, [crew, activeJob.id])

  const displayedCrew = (siteCrew.length > 0 ? siteCrew : crew)

  const handleAddQuickWorker = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickName.trim()) {
      showToast("Worker Name Required", "Please enter the worker's name", "warning")
      return
    }
    addWorkerToCrew(quickName.trim(), quickRole, "", undefined, null, activeJob.id, true)
    setQuickName("")
    setIsQuickAddOpen(false)
    showToast("Worker Added & Checked In", `${quickName.trim()} added to ${activeJob.name}`, "success")
  }

  const attendingCrew = displayedCrew.filter((w) => activeCrewIds.includes(w.id))

  const handleFinishMeeting = async () => {
    if (!activeTopic) return
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "toolbox_talk",
        title: `Toolbox Talk #${activeTopic.number}: ${language === "es" ? activeTopic.titleEs : activeTopic.titleEn}`,
        data: {
          topicId: activeTopic.id,
          topicNumber: activeTopic.number,
          topicTitle: language === "es" ? activeTopic.titleEs : activeTopic.titleEn,
          oshaStandard: activeTopic.oshaStandard,
          attendees: attendingCrew.map((c) => c.name),
          durationMinutes: 15,
          jobSiteName: activeJob.name,
          notes: customNotes,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )
    setIsSubmitting(false)
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {isBoss ? (
        /* =========================================================================
         * OPTION 2: BOSS SITE-BY-SITE PROJECT ATTENDANCE CARDS
         * ========================================================================= */
        <div className="space-y-4">
          {/* Compact Filter Bar */}
          <div className="p-3 rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-card border border-primary/20 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Badge className="bg-primary text-white border-0 text-[9.5px] font-bold px-2 py-0.5">
                  {isEs ? "ASISTENCIA EN OBRA" : "FIELD ATTENDANCE"}
                </Badge>
                <span className="text-[10px] text-muted-foreground font-semibold">
                  {isEs ? "Registros Diarios de Seguridad" : "Daily Safety Sign-ins"}
                </span>
              </div>
              <span className="text-[10.5px] font-mono text-muted-foreground font-bold shrink-0">
                {jobsites.length} {isEs ? "Obras" : "Sites"}
              </span>
            </div>

            {/* Quick Site Picker: Dropdown or Horizontal Site Chips */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <select
                  value={selectedSiteFilter}
                  onChange={(e) => setSelectedSiteFilter(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-border/80 bg-background/95 px-3 py-2 text-xs font-bold text-foreground shadow-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 pr-8 cursor-pointer truncate"
                >
                  <option value="all">{isEs ? "🌐 Todos los Proyectos" : "🌐 All Projects"}</option>
                  {jobsites.map((site) => (
                    <option key={site.id} value={site.id}>
                      #{site.jobNumber} - {site.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>

              {selectedSiteFilter !== "all" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedSiteFilter("all")}
                  className="h-8 rounded-xl text-[11px] font-bold border-border/70 text-primary hover:bg-primary/5 shrink-0 px-2.5"
                >
                  {isEs ? "Mostrar Todos" : "Show All"}
                </Button>
              )}
            </div>
          </div>

          {/* Project-by-Project Attendance Cards (Responsive 2-Column Grid to save vertical space) */}
          <div className={`grid gap-3 ${selectedSiteFilter === "all" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
            {jobsites
              .filter((site) => selectedSiteFilter === "all" || site.id === selectedSiteFilter)
              .map((site) => {
              // Get all meetings for this site
              const siteMeetings = submissions.filter((s) => {
                if (s.moduleType !== "toolbox_talk") return false
                const meetingSite = s.data?.jobSiteName || s.jobSiteName || ""
                return (
                  meetingSite.toLowerCase().includes(site.name.toLowerCase()) ||
                  s.jobSiteId === site.id
                )
              })

              // Fallback to latest meeting if demo site
              const latestMeeting = siteMeetings[0] || (site.id === activeJob.id ? submissions.find((s) => s.moduleType === "toolbox_talk") : null)
              const attendees = (latestMeeting?.data?.attendees as string[]) || []
              const hasMeetingToday = Boolean(latestMeeting)
              const isExpanded = expandedLogId === site.id

              let dateFormatted = "Today"
              if (latestMeeting?.timestamp) {
                try {
                  const d = new Date(latestMeeting.timestamp)
                  if (!isNaN(d.getTime())) {
                    dateFormatted = d.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  }
                } catch {}
              }

              return (
                <div
                  key={site.id}
                  className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden transition-all hover:border-primary/40 flex flex-col justify-between"
                >
                  {/* Card Content */}
                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-primary">
                          <Building2 className="size-3.5 shrink-0" />
                          <span className="text-[10px] font-mono font-bold">#{site.jobNumber}</span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-black text-foreground tracking-tight leading-snug truncate">
                          {site.name}
                        </h3>
                        <p className="text-[10.5px] text-muted-foreground flex items-center gap-1">
                          <MapPin className="size-2.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{site.address || "Downtown Metro Area"}</span>
                        </p>
                      </div>

                      {hasMeetingToday ? (
                        <Badge className="bg-emerald-600 text-white font-bold text-[9.5px] px-2 py-0.5 shrink-0 flex items-center gap-1 shadow-2xs">
                          <CheckCircle2 className="size-3" />
                          <span>{attendees.length} {isEs ? "Presentes" : "Present"}</span>
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[9.5px] font-bold text-muted-foreground border-border/80 shrink-0">
                          {isEs ? "Pendiente Hoy" : "Pending Today"}
                        </Badge>
                      )}
                    </div>

                    {/* Latest Meeting Topic & Foreman Info */}
                    {hasMeetingToday && latestMeeting ? (
                      <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-bold text-foreground truncate">
                            {latestMeeting.title || "Toolbox Talk: Site Safety"}
                          </span>
                          <span className="text-[9.5px] font-mono text-muted-foreground shrink-0 pl-1">
                            {dateFormatted}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                          <span>
                            Foreman: <strong className="text-foreground">{latestMeeting.foremanName || foremanName}</strong>
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5 text-[10px]">
                            <CheckCircle2 className="size-2.5" /> Signed
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-muted/20 border border-dashed border-border/70 text-center">
                        <p className="text-[10.5px] text-muted-foreground">{isEs ? "Sin charla de seguridad hoy" : "No safety meeting today"}</p>
                      </div>
                    )}

                    {/* Toggle Button: View Roster */}
                    {hasMeetingToday && attendees.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedLogId(isExpanded ? null : site.id)}
                        className="w-full h-8 rounded-xl text-[11px] font-bold gap-1.5 border-border/80 text-foreground hover:bg-primary/5 hover:text-primary hover:border-primary/30 cursor-pointer"
                      >
                        <Users className="size-3 text-primary" />
                        <span>{isExpanded ? (isEs ? "Ocultar Lista" : "Hide Roster") : `${isEs ? "Ver Lista" : "View Roster"} (${attendees.length})`}</span>
                        {isExpanded ? <ChevronUp className="size-3 ml-auto" /> : <ChevronDown className="size-3 ml-auto" />}
                      </Button>
                    )}
                  </div>

                  {/* Clean Formatted Table (Visible when Expanded) */}
                  {isExpanded && attendees.length > 0 && (
                    <div className="border-t border-border/70 bg-muted/15 p-3.5 space-y-2.5 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between text-xs font-bold text-foreground pb-1 border-b border-border/60">
                        <span>Worker Name</span>
                        <span>Trade / Sign-off</span>
                      </div>

                      <div className="divide-y divide-border/40 max-h-60 overflow-y-auto">
                        {attendees.map((workerName, idx) => {
                          const matched = crew.find((c) => c.name.toLowerCase() === workerName.toLowerCase())
                          return (
                            <div key={idx} className="flex items-center justify-between py-2 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 font-mono text-[10px] font-bold">
                                  {idx + 1}
                                </span>
                                <span className="font-bold text-foreground truncate text-xs">
                                  {workerName}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10.5px] text-muted-foreground font-medium">
                                  {matched?.role || "Craft Worker"}
                                </span>
                                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 text-[9px] font-bold px-1.5 py-0.5">
                                  ✓ Signed
                                </Badge>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span>Verification: GPS & Attestation Timestamped</span>
                        <span className="font-bold text-emerald-600">Audit Compliant</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* =========================================================================
         * FOREMAN ACTIVE SESSION VIEW (Unchanged for field operations)
         * ========================================================================= */
        <div className="rounded-3xl border border-primary/20 bg-card p-4 shadow-xs space-y-4">
          {/* Topic Header & Time Protocol */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Badge className="bg-amber-600 text-white font-bold text-[10px] px-2.5 py-0.5 shadow-2xs">
                {isEs ? `Tema #${activeTopic?.number || 14}` : `Topic #${activeTopic?.number || 14}`}
              </Badge>
              <div className="flex items-center gap-1.5 text-sky-800 bg-sky-500/15 border border-sky-500/25 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                <Clock className="size-3 text-sky-700" />
                <span>{isEs ? "PROTOCOLO 15 MIN" : "15 MIN PROTOCOL"}</span>
              </div>
            </div>

            <h2 className="text-base font-black text-foreground tracking-tight leading-snug">
              {language === "es" ? activeTopic?.titleEs : activeTopic?.titleEn}
            </h2>

            <p className="text-xs text-muted-foreground font-medium">
              Concrete Division • Zone 4B Slab Prep
            </p>
          </div>

          {/* 2 Tabs: Safety Guide | Crew Attendance */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-muted/70 border border-border/60">
            <button
              type="button"
              onClick={() => setTalkTab("guide")}
              className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold transition-all px-2 cursor-pointer ${
                talkTab === "guide"
                  ? "bg-background text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookOpen className="size-4 text-primary shrink-0" />
              <span className="truncate">{isEs ? "Guía de Seguridad" : "Safety Guide"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTalkTab("attendance")}
              className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold transition-all px-2 cursor-pointer ${
                talkTab === "attendance"
                  ? "bg-background text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="size-4 text-primary shrink-0" />
              <span className="truncate">{isEs ? "Asistencia" : "Attendance"}</span>
              <Badge className="bg-emerald-600 text-white text-[9.5px] h-4.5 px-1.5 ml-0.5 shrink-0 font-bold">
                {attendingCrew.length}/{crew.length}
              </Badge>
            </button>
          </div>

          {talkTab === "guide" ? (
            <div className="space-y-3.5">
              <div className="relative rounded-2xl overflow-hidden border border-sky-500/30 bg-gradient-to-br from-sky-500/10 via-primary/5 to-background aspect-16/9 flex flex-col justify-end p-3 text-foreground shadow-xs">
                <div className="relative z-10 flex items-center gap-2 text-[11px] font-medium bg-background/90 backdrop-blur-sm p-2.5 rounded-xl border border-border shadow-xs">
                  <span className="size-2.5 rounded-full bg-sky-500 animate-pulse shrink-0" />
                  <span className="truncate font-semibold text-sky-950">Continuous water-feed control mandatory at blade arbor</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border/60 text-xs">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">{isEs ? "Norma OSHA" : "OSHA Standard"}</p>
                  <p className="font-bold text-foreground text-xs">{activeTopic?.oshaStandard || "29 CFR 1926.1153"}</p>
                  <p className="text-[10px] text-muted-foreground">{isEs ? "Sílice Respirable" : "Respirable Silica"}</p>
                </div>
                <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] font-bold">
                  REF: T-14B
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-primary/10 border border-primary/20 gap-2">
                <div className="text-xs min-w-0">
                  <p className="font-bold text-foreground">{isEs ? "¿Guía de reunión revisada?" : "Meeting guide reviewed?"}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{isEs ? "Siguiente paso: Registrar asistencia" : "Next step: Record crew attendance"}</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setTalkTab("attendance")}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEs ? "IR A LISTA" : "GO TO ROSTER"}
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  {isEs ? `Firma de Cuadrilla (${attendingCrew.length} Presentes)` : `Crew Sign-off (${attendingCrew.length} Present)`}
                </span>

              </div>

              {/* Quick Add Worker Form for Foreman */}
              {isQuickAddOpen && (
                <form
                  onSubmit={handleAddQuickWorker}
                  className="p-3 rounded-2xl border border-primary/30 bg-primary/5 space-y-2.5 animate-in fade-in duration-150"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Add Present Worker to {activeJob.name}</span>
                    <button
                      type="button"
                      onClick={() => setIsQuickAddOpen(false)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Worker Full Name (e.g. John Doe)"
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      className="h-8 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-semibold focus:outline-none focus:border-primary"
                    />
                    <select
                      value={quickRole}
                      onChange={(e) => setQuickRole(e.target.value)}
                      className="h-8 px-2 rounded-xl border border-border/80 bg-background text-xs font-semibold focus:outline-none focus:border-primary"
                    >
                      <option value="Craft Laborer">Craft Laborer</option>
                      <option value="Concrete Finisher">Concrete Finisher</option>
                      <option value="Carpenter / Formwork">Carpenter / Formwork</option>
                      <option value="Ironworker / Rebar">Ironworker / Rebar</option>
                      <option value="Equipment Operator">Equipment Operator</option>
                      <option value="Apprentice">Apprentice</option>
                    </select>
                  </div>
                  <Button
                    type="submit"
                    size="xs"
                    className="w-full h-7 bg-primary text-primary-foreground font-bold rounded-lg text-xs"
                  >
                    Check In Worker
                  </Button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-1.5">
                {displayedCrew.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-border/80 bg-muted/20 text-center space-y-2.5">
                    <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                      <Users className="size-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-foreground">No Crew Assigned to this Site</h4>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        The Boss has not assigned workers to #{activeJob.jobNumber} yet.
                      </p>
                    </div>
                    {!showAllPool && crew.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setShowAllPool(true)}
                        className="text-[11px] font-bold text-primary border-primary/30 h-7"
                      >
                        {isEs ? "Mostrar Todos" : "Show All"} Company Workers ({crew.length})
                      </Button>
                    )}
                  </div>
                ) : (
                  displayedCrew.map((worker) => {
                    const isAttending = activeCrewIds.includes(worker.id)
                    return (
                      <div
                        key={worker.id}
                        onClick={() => toggleWorkerActive(worker.id)}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                          isAttending
                            ? "border-primary bg-primary/5 shadow-xs"
                            : "border-border/60 bg-muted/20 opacity-60 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isAttending ? (
                            <CheckSquare className="size-4.5 text-primary shrink-0" />
                          ) : (
                            <Square className="size-4.5 text-muted-foreground shrink-0" />
                          )}
                          <div className="truncate">
                            <p className="text-xs font-bold text-foreground truncate">{worker.name}</p>
                            <p className="text-[10.5px] text-muted-foreground truncate">{worker.role}</p>
                          </div>
                        </div>
                        {isAttending && (
                          <Badge variant="success" className="text-[9.5px] h-4.5 px-2 font-bold">
                            Verified
                          </Badge>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    openVoiceModal("Attendance", (transcript, audioUri, duration) => {
                      if (audioUri) {
                        setVoiceAudioUri(audioUri)
                        setVoiceAudioDuration(duration)
                        showToast(
                          isEs ? "Nota de voz adjunta" : "Voice Note Attached",
                          isEs ? "Audio de asistencia adjunto." : "Attendance voice recording attached.",
                          "success"
                        )
                      } else if (transcript) {
                        setCustomNotes((prev) => `${prev}\nVoice attendees: ${transcript}`)
                      }
                    })
                  }
                  className="text-xs font-bold gap-1.5 text-primary border-primary/30 h-9 rounded-xl"
                >
                  <Mic className="size-3.5" /> {isEs ? "Asistencia por Voz" : "Voice Attendance"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowQRModal(true)}
                  className="text-xs font-bold gap-1.5 ml-auto h-9 rounded-xl"
                >
                  <QrCode className="size-3.5" /> {isEs ? "Registro QR" : "QR Sign-In"}
                </Button>
              </div>

              {voiceAudioUri && (
                <VoiceAudioPlayer
                  audioUri={voiceAudioUri}
                  duration={voiceAudioDuration}
                  label={isEs ? "Nota de Voz de Asistencia" : "Attendance Voice Note"}
                  onRemove={() => {
                    setVoiceAudioUri("")
                    setVoiceAudioDuration(undefined)
                  }}
                />
              )}

              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-muted-foreground block">
                  {isEs ? "Firma de Atestación del Capataz:" : "Foreman Meeting Attestation Signature:"}
                </label>
                <SignaturePad onSave={setSignatureData} />
              </div>
            </div>
          )}

          <Button
            type="button"
            onClick={handleFinishMeeting}
            disabled={isSubmitting}
            className="w-full min-h-12 py-3 px-3 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md gap-2 rounded-2xl active:scale-98 transition-transform whitespace-normal text-center leading-snug flex items-center justify-center cursor-pointer"
          >
            <Send className="size-4 shrink-0" />
            <span>{isEs ? "FINALIZAR CHARLA Y ENVIAR AL JEFE" : "FINISH MEETING & SEND NOTICE TO BOSS"}</span>
          </Button>
        </div>
      )}

      {/* Concrete Topics Library Section */}
      <div className="space-y-3.5 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            {isEs ? "Biblioteca de Temas de Concreto (OSHA 1926)" : "Concrete Topics Library (OSHA 1926 Standard)"}
          </h3>
          <Badge variant="outline" className="text-[10px] font-bold px-2 py-0.5">
            {isEs ? "26 Temas" : "26 Topics"}
          </Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
          <Input
            placeholder={isEs ? "Buscar temas por norma o palabra clave..." : "Search topics by standard or keyword..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9.5 h-10 text-xs rounded-xl"
          />
        </div>

        {/* Topics List */}
        <div className="space-y-3">
          {MOCK_TOOLBOX_TOPICS.filter((t) =>
            t.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.oshaStandard.toLowerCase().includes(searchQuery.toLowerCase())
          ).map((topic) => {
            const isCurrent = activeTopic?.id === topic.id
            return (
              <div
                key={topic.id}
                className={`rounded-3xl border p-4 transition-all shadow-xs space-y-2.5 ${
                  isCurrent
                    ? "border-primary bg-primary/5"
                    : "border-border/80 bg-card hover:border-primary/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">#{topic.number}</span>
                    {topic.number === 19 ? (
                      <Badge className="bg-amber-500/15 text-amber-800 border border-amber-500/30 text-[9.5px] font-bold px-2">
                        REVIEW APPROACHING
                      </Badge>
                    ) : topic.number === 1 ? (
                      <Badge className="bg-rose-500/15 text-rose-800 border border-rose-500/30 text-[9.5px] font-bold px-2">
                        NEEDS RENEWAL
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[9.5px] font-semibold px-2 border-border/80 text-muted-foreground">
                        {topic.oshaStandard}
                      </Badge>
                    )}
                  </div>
                  <span className="text-[10.5px] text-muted-foreground flex items-center gap-1 font-medium">
                    <Clock className="size-3 text-primary" />
                    15 Min Guided Talk
                  </span>
                </div>

                <h4 className="text-xs font-bold text-foreground leading-snug">{isEs ? topic.titleEs : topic.titleEn}</h4>
                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {topic.keyHazards.join(" • ")}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-border/50">
                  <span className="text-[10.5px] text-muted-foreground">
                    {isEs ? "Última:" : "Last:"} {topic.lastCovered || (isEs ? "Hace 3 meses" : "3 months ago")}
                  </span>
                  <Button
                    size="xs"
                    onClick={() => {
                      setActiveTopic(topic)
                      setTalkTab("guide")
                    }}
                    className={`h-7 px-3 rounded-lg text-xs font-bold ${
                      isCurrent
                        ? "bg-primary text-white shadow-2xs"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    }`}
                  >
                    {isCurrent ? (isEs ? "Charla Activa" : "Active Talk") : (isEs ? "Iniciar Charla" : "Launch Talk")}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* QR Code Crew Bottom Drawer */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setShowQRModal(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-t-3xl bg-card p-5 pb-8 shadow-2xl border-t border-border space-y-3.5 text-center animate-in slide-in-from-bottom duration-200 safe-area-bottom">
            {/* Drawer Drag Handle */}
            <div className="w-12 h-1.5 bg-muted-foreground/30 rounded-full mx-auto" />

            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div className="flex items-center gap-2 text-left">
                <div className="flex size-7 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <QrCode className="size-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Toolbox Talk Crew Sign-In
                  </h3>
                  <p className="text-[10.5px] text-muted-foreground">Point mobile camera to sign meeting roster</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQRModal(false)}
                className="size-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground font-bold text-xs transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex justify-center py-1">
              <div className="p-3.5 bg-white rounded-3xl shadow-sm border border-slate-200">
                <QrCode className="size-40 text-slate-900 mx-auto" />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Workers scan this code to confirm attendance for <strong>{activeTopic?.titleEn || "Toolbox Talk"}</strong>.
            </p>

            <Button
              type="button"
              onClick={() => setShowQRModal(false)}
              className="w-full h-12 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md rounded-2xl cursor-pointer"
            >
              Done / Return
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
