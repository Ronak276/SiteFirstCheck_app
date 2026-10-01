import * as React from "react"
import { useApp } from "@/context/AppContext"
import { MOCK_TOOLBOX_TOPICS } from "@/data/mockData"
import type { ToolboxTopic } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SignaturePad } from "@/components/common/SignaturePad"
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
} from "lucide-react"

export function TalksView() {
  const {
    activeJob,
    crew,
    activeCrewIds,
    toggleWorkerActive,
    repeatLastCrew,
    openVoiceModal,
    addSubmission,
    bossEmail,
    language,
    t,
  } = useApp()

  const [activeTopic, setActiveTopic] = React.useState<ToolboxTopic | null>(MOCK_TOOLBOX_TOPICS[2] || MOCK_TOOLBOX_TOPICS[0]) // Default #14 Silica Dust
  const [talkTab, setTalkTab] = React.useState<"guide" | "attendance">("guide")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [signatureData, setSignatureData] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [customNotes, setCustomNotes] = React.useState("")
  const [showQRModal, setShowQRModal] = React.useState(false)

  const attendingCrew = crew.filter((w) => activeCrewIds.includes(w.id))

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
      {/* Active Talk Session Card */}
      <div className="rounded-3xl border border-primary/20 bg-card p-4 shadow-xs space-y-4">
        {/* Topic Header & Time Protocol */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Badge className="bg-amber-600 text-white font-bold text-[10px] px-2.5 py-0.5 shadow-2xs">
              Topic #{activeTopic?.number || 14}
            </Badge>
            <div className="flex items-center gap-1.5 text-sky-800 bg-sky-500/15 border border-sky-500/25 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
              <Clock className="size-3 text-sky-700" />
              <span>15 MIN PROTOCOL</span>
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
            className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold transition-all px-2 ${
              talkTab === "guide"
                ? "bg-background text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BookOpen className="size-4 text-primary shrink-0" />
            <span className="truncate">Safety Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setTalkTab("attendance")}
            className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold transition-all px-2 ${
              talkTab === "attendance"
                ? "bg-background text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="size-4 text-primary shrink-0" />
            <span className="truncate">Attendance</span>
            <Badge className="bg-emerald-600 text-white text-[9.5px] h-4.5 px-1.5 ml-0.5 shrink-0 font-bold">
              {attendingCrew.length}/{crew.length}
            </Badge>
          </button>
        </div>

        {talkTab === "guide" ? (
          <div className="space-y-3.5">
            {/* Hero Safety Demonstration Image / Visual Guide */}
            <div className="relative rounded-2xl overflow-hidden border border-sky-500/30 bg-gradient-to-br from-sky-500/10 via-primary/5 to-background aspect-16/9 flex flex-col justify-end p-3 text-foreground shadow-xs">
              <div className="relative z-10 flex items-center gap-2 text-[11px] font-medium bg-background/90 backdrop-blur-sm p-2.5 rounded-xl border border-border shadow-xs">
                <span className="size-2.5 rounded-full bg-sky-500 animate-pulse shrink-0" />
                <span className="truncate font-semibold text-sky-950">Continuous water-feed control mandatory at blade arbor</span>
              </div>
            </div>

            {/* OSHA Standard Bar */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border/60 text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-bold">OSHA Standard</p>
                <p className="font-bold text-foreground text-xs">{activeTopic?.oshaStandard || "29 CFR 1926.1153"}</p>
                <p className="text-[10px] text-muted-foreground">Respirable Silica</p>
              </div>
              <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] font-bold">
                REF: T-14B
              </Badge>
            </div>

            {/* 5-Point Briefing Outline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                  5-Point Briefing Outline
                </h4>
                <Badge className="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-0 text-[9px]">
                  Verbal Checklist
                </Badge>
              </div>

              <div className="space-y-2">
                {[
                  {
                    num: "1",
                    title: "Engineering Controls Priority",
                    desc: "Never dry-sweep interior or slab dust. Always engage integrated wet delivery or compliant cyclonic vacuum extraction before trigger pull.",
                  },
                  {
                    num: "2",
                    title: "Vacuum Shrouds & HEPA Filtration",
                    desc: "Verify cowl clearance on 7-inch angle grinders. Confirm 99.97% HEPA filter pulse mechanism is cycling every 15 minutes.",
                  },
                  {
                    num: "3",
                    title: "N95 & Half-Mask Elastomeric Fit Tests",
                    desc: "APF 10 minimum when water volume drops. Facial hair breaks the airtight seal; conduct positive/negative pressure seal check on-site.",
                  },
                  {
                    num: "4",
                    title: "Active Slurry Management & Cleanup",
                    desc: "Slurry left on deck dries into toxic airborne dust within 40 minutes under wind. Squeegee and wet-vac containment into marked drums immediately.",
                  },
                  {
                    num: "5",
                    title: "Exclusion Zone & Downwind Warning",
                    desc: "Erect red warning ribbon at a 25-ft radius when conducting saw-cutting without secondary capture. Notify adjacent trades prior to start.",
                  },
                ].map((item) => (
                  <div
                    key={item.num}
                    className="p-3 rounded-2xl border border-border/80 bg-muted/20 text-xs space-y-1 shadow-2xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-[10px]">
                        {item.num}
                      </span>
                      <h5 className="font-bold text-foreground">{item.title}</h5>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed pl-7">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Step Banner: Go to Roster */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-primary/10 border border-primary/20 gap-2">
              <div className="text-xs min-w-0">
                <p className="font-bold text-foreground">Meeting guide reviewed?</p>
                <p className="text-[10px] text-muted-foreground truncate">Next step: Record crew attendance</p>
              </div>
              <Button
                size="sm"
                onClick={() => setTalkTab("attendance")}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1 shadow-xs whitespace-nowrap shrink-0"
              >
                GO TO ROSTER
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>
        ) : (
          /* Attendance Tab */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Crew Sign-off ({attendingCrew.length} Present)
              </span>
              <Button
                variant="outline"
                size="xs"
                onClick={repeatLastCrew}
                className="text-[10px] h-6 text-primary border-primary/30"
              >
                Repeat Last Crew
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {crew.map((worker) => {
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
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  openVoiceModal("Attendance", (transcript) =>
                    setCustomNotes((prev) => `${prev}\nVoice attendees: ${transcript}`)
                  )
                }
                className="text-xs font-bold gap-1.5 text-primary border-primary/30 h-9 rounded-xl"
              >
                <Mic className="size-3.5" /> Voice Attendance
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowQRModal(true)}
                className="text-xs font-bold gap-1.5 ml-auto h-9 rounded-xl"
              >
                <QrCode className="size-3.5" /> QR Sign-In
              </Button>
            </div>

            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-muted-foreground block">
                Foreman Meeting Attestation Signature:
              </label>
              <SignaturePad onSave={setSignatureData} />
            </div>
          </div>
        )}

        {/* Action Button: Finish Meeting */}
        <Button
          type="button"
          onClick={handleFinishMeeting}
          disabled={isSubmitting}
          className="w-full min-h-12 py-3 px-3 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md gap-2 rounded-2xl active:scale-98 transition-transform whitespace-normal text-center leading-snug flex items-center justify-center"
        >
          <Send className="size-4 shrink-0" />
          <span>FINISH MEETING & SEND NOTICE TO BOSS</span>
        </Button>

        <p className="text-center text-[10.5px] text-muted-foreground leading-tight">
          Automatic email confirmation sent to boss (<span className="font-bold text-foreground">{bossEmail}</span>) with crew sign-in sheet PDF & GPS verification timestamp.
        </p>
      </div>

      {/* Concrete Topics Library Section */}
      <div className="space-y-3.5 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            Concrete Topics Library (OSHA 1926 Standard)
          </h3>
          <Badge variant="outline" className="text-[10px] font-bold px-2 py-0.5">
            26 Topics
          </Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
          <Input
            placeholder="Search topics by standard or keyword..."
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

                <h4 className="text-xs font-bold text-foreground leading-snug">{topic.titleEn}</h4>
                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {topic.keyHazards.join(" • ")}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-border/50">
                  <span className="text-[10.5px] text-muted-foreground">
                    Last: {topic.lastCovered || "3 months ago"}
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
                    {isCurrent ? "Active Talk" : "Launch Talk"}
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
