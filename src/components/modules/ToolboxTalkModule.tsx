import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_TOOLBOX_TOPICS } from "@/data/mockData"
import type { ToolboxTopic } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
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
} from "lucide-react"

export function ToolboxTalkModule() {
  const {
    closeModule,
    activeJob,
    crew,
    activeCrewIds,
    toggleWorkerActive,
    repeatLastCrew,
    addWorkerToCrew,
    openVoiceModal,
    addSubmission,
    language,
    t,
    bossEmail,
  } = useApp()

  const [selectedTopic, setSelectedTopic] = React.useState<ToolboxTopic | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [filterMode, setFilterMode] = React.useState<"recommended" | "recent" | "all">("recommended")
  const [showQRModal, setShowQRModal] = React.useState(false)
  const [showAddWorkerModal, setShowAddWorkerModal] = React.useState(false)
  const [newWorkerName, setNewWorkerName] = React.useState("")
  const [newWorkerRole, setNewWorkerRole] = React.useState("")
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [customNotes, setCustomNotes] = React.useState("")

  const filteredTopics = MOCK_TOOLBOX_TOPICS.filter((topic) => {
    const title = language === "es" ? topic.titleEs : topic.titleEn
    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topic.oshaStandard.toLowerCase().includes(searchQuery.toLowerCase()) ||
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

  const attendingCrew = crew.filter((w) => activeCrewIds.includes(w.id))

  const handleVoiceAddAttendees = () => {
    openVoiceModal("Toolbox Talk Attendees", (transcript) => {
      setCustomNotes((prev) => (prev ? `${prev}\nCrew notes: ${transcript}` : `Crew notes: ${transcript}`))
    })
  }

  const handleSaveDraft = async () => {
    if (!selectedTopic) return
    setIsSubmitting(true)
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
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      true
    )
    setIsSubmitting(false)
    closeModule()
  }

  const handleCompleteAndSend = async () => {
    if (!selectedTopic) return
    setIsSubmitting(true)
    await addSubmission(
      {
        moduleType: "toolbox_talk",
        title: `Toolbox Talk #${selectedTopic.number}: ${language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn}`,
        data: {
          topicId: selectedTopic.id,
          topicNumber: selectedTopic.number,
          topicTitle: language === "es" ? selectedTopic.titleEs : selectedTopic.titleEn,
          oshaStandard: selectedTopic.oshaStandard,
          attendees: attendingCrew.map((c) => c.name),
          durationMinutes: selectedTopic.durationMinutes,
          notes: customNotes,
          jobSiteName: activeJob.name,
          jobSiteNumber: activeJob.jobNumber,
        },
        recipients: [bossEmail],
        signatureUri: signatureData,
      },
      false
    )
    setIsSubmitting(false)
    closeModule()
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <BookOpen className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Pláticas de Seguridad Semanales" : "Weekly Toolbox Safety Talks"}
              </h2>
              <Badge variant="secondary" className="text-[9.5px] font-bold shrink-0">
                {activeJob.trade.split("&")[0]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Reúna a su cuadrilla los viernes durante 15 minutos. Seleccione un tema, revise los puntos clave y registre la asistencia."
                : "Gather your crew weekly for a 15-minute safety talk. Select a topic, review key hazard controls, and record crew attendance."}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        {!selectedTopic ? (
          <div className="space-y-4">

            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <Input
                  placeholder={
                    language === "es"
                      ? "Buscar por tema, número u OSHA..."
                      : "Search topics by keyword, OSHA standard..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterMode("recommended")}
                  className={`flex-1 py-1.5 rounded-lg text-center transition-all ${
                    filterMode === "recommended"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "es" ? "Recomendados" : "Recommended Today"}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("recent")}
                  className={`flex-1 py-1.5 rounded-lg text-center transition-all ${
                    filterMode === "recent"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "es" ? "Recientes" : "Recently Used"}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`flex-1 py-1.5 rounded-lg text-center transition-all ${
                    filterMode === "all"
                      ? "bg-background text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "es" ? "Todos (26)" : "All Topics (26)"}
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredTopics.map((topic) => {
                const title = language === "es" ? topic.titleEs : topic.titleEn

                return (
                  <div
                    key={topic.id}
                    onClick={() => setSelectedTopic(topic)}
                    className="group rounded-2xl border border-border bg-card p-3.5 transition-all hover:border-primary/50 hover:bg-muted/30 cursor-pointer shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-xs font-mono">
                          #{topic.number}
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                            {title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted-foreground">
                            <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-[10px]">
                              {topic.oshaStandard}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="size-3" />
                              15 min
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        {topic.lastCovered ? (
                          <Badge variant="outline" className="text-[9px] h-5 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                            Covered {topic.lastCovered}
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="text-[9px] h-5">
                            Not Covered Yet
                          </Badge>
                        )}
                        <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-in slide-in-from-right duration-200">
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-card p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="default" className="text-[10px]">
                      Topic #{selectedTopic.number}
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
                  15-Minute Crew Meeting
                </span>
              </div>
            </div>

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

                <div className="space-y-2 pt-1">
                  <h5 className="text-xs font-bold text-foreground">Discussion Points:</h5>
                  {selectedTopic.discussionPoints.map((point, index) => (
                    <div
                      key={index}
                      className="p-2.5 rounded-xl border border-border/60 bg-muted/30 text-xs leading-relaxed text-foreground"
                    >
                      {point}
                    </div>
                  ))}
                </div>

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
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-primary" />
                    <CardTitle className="text-sm">
                      {t.crewToday} ({attendingCrew.length} Present)
                    </CardTitle>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={repeatLastCrew}
                    className="text-[11px] h-7 bg-primary/5 text-primary border-primary/30"
                  >
                    {t.repeatLastCrew}
                  </Button>
                </div>
                <CardDescription>
                  {language === "es"
                    ? "Marque los trabajadores que asistieron a la reunión de seguridad:"
                    : "Check off workers who participated in this safety meeting:"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {crew.filter((w) => w.jobSiteId === activeJob.id).length === 0 ? (
                    <div className="sm:col-span-2 p-5 rounded-xl border border-dashed border-border/80 bg-muted/20 text-center space-y-2">
                      <div className="mx-auto flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                        <Users className="size-4" />
                      </div>
                      <p className="text-xs font-bold text-foreground">No Crew Assigned to #{activeJob.jobNumber}</p>
                      <p className="text-[11px] text-muted-foreground">
                        The Boss has not assigned workers to this site yet.
                      </p>
                    </div>
                  ) : (
                    crew
                      .filter((w) => w.jobSiteId === activeJob.id)
                      .map((worker) => {
                        const isAttending = activeCrewIds.includes(worker.id)
                        return (
                          <div
                            key={worker.id}
                            onClick={() => toggleWorkerActive(worker.id)}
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
                                Signed
                              </Badge>
                            )}
                          </div>
                        )
                      })
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setShowAddWorkerModal(true)}
                    className="text-xs gap-1"
                  >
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
                    {language === "es" ? "Dictar Asistentes por Voz" : "Voice Attendee List"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => setShowQRModal(true)}
                    className="text-xs gap-1 ml-auto"
                  >
                    <QrCode className="size-3.5" />
                    {language === "es" ? "Código QR Cuadrilla" : "QR Crew Sign-In"}
                  </Button>
                </div>

                <div className="pt-2">
                  <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                    Meeting Discussion Notes / Questions Raised:
                  </label>
                  <Input
                    placeholder="e.g., Crew requested 2 extra water mist bottles for concrete saws."
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-foreground">
                      Foreman Sign-Off & Attestation
                    </h5>
                    <p className="text-[11px] text-muted-foreground">
                      I attest that I conducted this 15-minute safety meeting with the listed crew.
                    </p>
                  </div>
                  <InvisibleAIPill label="Verified Attendance" confidence="100%" />
                </div>

                <SignaturePad onSave={setSignatureData} />
              </CardContent>
            </Card>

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
                disabled={isSubmitting || attendingCrew.length === 0}
                className="flex-1 text-xs gap-1.5 font-bold shadow-md"
              >
                <Send className="size-3.5" />
                {t.submitNow}
              </Button>
            </div>
          </div>
        )}
      </div>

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
                    TALK #{selectedTopic?.number || "1"}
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

      {showAddWorkerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl space-y-3">
            <h4 className="text-sm font-bold text-foreground">Add Worker to Active Crew</h4>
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
                  placeholder="e.g. Concrete Finisher"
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
                  if (newWorkerName) {
                    addWorkerToCrew(newWorkerName, newWorkerRole, "(555) 019-2819")
                    setNewWorkerName("")
                    setNewWorkerRole("")
                    setShowAddWorkerModal(false)
                  }
                }}
                className="flex-1 text-xs"
              >
                Add Worker
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
