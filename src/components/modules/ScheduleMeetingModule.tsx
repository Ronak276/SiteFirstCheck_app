import * as React from "react"
import { useApp } from "@/context/AppContext"
import { submissionsService } from "@/services/submissionsService"
import { googleMeetService, isGoogleMeetUrl } from "@/services/googleMeetService"
import { downloadMeetingIcs, parseMeetingDateTime } from "@/lib/icsGenerator"
import { validateDescriptiveText } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { SubmissionRecord } from "@/types"
import {
  ArrowLeft,
  Video,
  MapPin,
  Send,
  Phone,
  Calendar,
  Clock,
  CheckCircle2,
  RefreshCw,
  CalendarPlus,
  ExternalLink,
  Trash2,
  Building2,
} from "lucide-react"

const TIME_SLOTS = [
  "08:00 AM",
  "09:30 AM",
  "11:00 AM",
  "01:30 PM",
  "03:00 PM",
  "04:30 PM",
] as const

function toLocalDateIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function getNextBusinessDateIso(daysAhead = 1): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + daysAhead)
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1)
  }
  return toLocalDateIso(d)
}

export function ScheduleMeetingModule() {
  const {
    closeModule,
    foremanName,
    foremanEmail,
    companyName,
    activeJob,
    brokerEmail,
    addSubmission,
    updateSubmission,
    submissions,
    showToast,
    language,
  } = useApp()

  const isEs = language === "es"
  const todayIso = toLocalDateIso(new Date())

  const meetingReasons = React.useMemo(
    () => [
      { id: "policy", label: isEs ? "Pregunta de Póliza" : "Policy Question" },
      { id: "coverage", label: isEs ? "Aumento de Cobertura" : "Coverage Increase" },
      { id: "claim", label: isEs ? "Revisión de Reclamo" : "Open Claim Review" },
      { id: "contract", label: isEs ? "Revisión de Contrato" : "Contract Indemnity Review" },
      { id: "audit", label: isEs ? "Auditoría / Nómina" : "Payroll / Annual Audit" },
      { id: "bonding", label: isEs ? "Fianzas / Licitación" : "Bid & Performance Bonding" },
      { id: "other", label: isEs ? "Revisión General" : "General Account Review" },
    ],
    [isEs]
  )

  const [selectedReason, setSelectedReason] = React.useState("contract")
  const [meetingType, setMeetingType] = React.useState<"virtual" | "phone" | "in_person">("virtual")
  const [selectedDate, setSelectedDate] = React.useState(() => getNextBusinessDateIso(1))
  const [selectedTime, setSelectedTime] = React.useState<string>("09:30 AM")
  const [notes, setNotes] = React.useState("")
  const [notesError, setNotesError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isSyncingSlots, setIsSyncingSlots] = React.useState(false)
  const [cloudMeetings, setCloudMeetings] = React.useState<SubmissionRecord[]>([])
  const [confirmedBooking, setConfirmedBooking] = React.useState<SubmissionRecord | null>(null)

  const loadLiveAvailability = React.useCallback(async () => {
    setIsSyncingSlots(true)
    try {
      const rows = await submissionsService.fetchScheduledMeetings()
      setCloudMeetings(rows)
    } finally {
      setIsSyncingSlots(false)
    }
  }, [])

  React.useEffect(() => {
    let active = true
    submissionsService.fetchScheduledMeetings().then((rows) => {
      if (active) setCloudMeetings(rows)
    })
    return () => {
      active = false
    }
  }, [submissions])

  // Merge cloud meetings with local/offline submissions so slot state updates immediately
  const allMeetings = React.useMemo(() => {
    const byId = new Map<string, SubmissionRecord>()
    cloudMeetings.forEach((m) => byId.set(m.id, m))
    submissions
      .filter((s) => s.moduleType === "schedule_meeting")
      .forEach((s) => {
        if (!byId.has(s.id)) byId.set(s.id, s)
      })
    return Array.from(byId.values())
  }, [cloudMeetings, submissions])

  const bookedSlotsForDate = React.useMemo(() => {
    const taken = new Set<string>()
    allMeetings.forEach((m) => {
      if (m.data?.bookingStatus === "cancelled") return
      if (m.data?.date === selectedDate && m.data?.time) {
        taken.add(String(m.data.time))
      }
    })
    return taken
  }, [allMeetings, selectedDate])

  const getSlotStatus = React.useCallback(
    (slot: string): "open" | "booked" | "past" => {
      if (bookedSlotsForDate.has(slot)) return "booked"
      if (selectedDate < todayIso) return "past"
      if (selectedDate === todayIso) {
        const slotTime = parseMeetingDateTime(selectedDate, slot).getTime()
        // Require at least 15 minutes lead time for same-day booking
        if (slotTime <= Date.now() + 15 * 60_000) return "past"
      }
      return "open"
    },
    [bookedSlotsForDate, selectedDate, todayIso]
  )

  const openSlotsCount = React.useMemo(
    () => TIME_SLOTS.filter((slot) => getSlotStatus(slot) === "open").length,
    [getSlotStatus]
  )

  // Derive the active open slot without triggering effect state cascades
  const activeTime = React.useMemo(() => {
    if (selectedTime && getSlotStatus(selectedTime) === "open") return selectedTime
    return TIME_SLOTS.find((slot) => getSlotStatus(slot) === "open") || ""
  }, [selectedTime, getSlotStatus])

  const upcomingCompanyMeetings = React.useMemo(() => {
    return allMeetings
      .filter((m) => {
        if (m.data?.bookingStatus === "cancelled") return false
        const dateVal = String(m.data?.date || "")
        if (!dateVal || dateVal < todayIso) return false
        return (
          !companyName ||
          !m.companyName ||
          m.companyName.toLowerCase() === companyName.toLowerCase() ||
          m.foremanEmail === foremanEmail
        )
      })
      .sort((a, b) => {
        const da = parseMeetingDateTime(String(a.data?.date || ""), String(a.data?.time || "")).getTime()
        const db = parseMeetingDateTime(String(b.data?.date || ""), String(b.data?.time || "")).getTime()
        return da - db
      })
  }, [allMeetings, companyName, foremanEmail, todayIso])

  const activeReasonObj = meetingReasons.find((r) => r.id === selectedReason)
  const jobAddress = [activeJob?.address, activeJob?.cityStateZip].filter(Boolean).join(", ")

  const handleDownloadIcsForRecord = (record: SubmissionRecord) => {
    const format = (record.data?.meetingFormat || "virtual") as "virtual" | "phone" | "in_person"
    const rLabel = String(record.data?.reasonLabel || record.data?.reason || "Broker Consultation")
    downloadMeetingIcs({
      uid: record.id,
      title: `SiteFirstCheck: ${rLabel} (${record.companyName})`,
      date: String(record.data?.date || todayIso),
      time: String(record.data?.time || "09:30 AM"),
      durationMinutes: 30,
      format,
      location: [record.jobSiteName, record.data?.jobAddress].filter(Boolean).join(" - "),
      meetingLink: record.data?.meetingLink ? String(record.data.meetingLink) : undefined,
      description: `Broker: John Grace at Reliable Risk Management\nJobsite: ${record.jobSiteName}\nNotes: ${record.data?.notes || "None"}`,
      organizerName: "John Grace at Reliable Risk Management",
      organizerEmail: brokerEmail,
      attendeeName: record.foremanName,
      attendeeEmail: record.foremanEmail || undefined,
    })
  }

  const validateNotes = (value: string): string => {
    const label = isEs ? "la agenda o notas" : "Agenda / Notes"
    return validateDescriptiveText(value, label, language, 3, true) || ""
  }

  const handleSubmit = async () => {
    if (!selectedDate || selectedDate < todayIso) {
      showToast(
        isEs ? "Fecha Inválida" : "Invalid Date",
        isEs ? "Selecciona hoy o una fecha futura." : "Please select today or a future date.",
        "warning"
      )
      return
    }

    if (!activeTime || getSlotStatus(activeTime) !== "open") {
      showToast(
        isEs ? "Horario No Disponible" : "Slot Unavailable",
        isEs ? "Por favor selecciona un horario disponible." : "Please select an available time slot.",
        "warning"
      )
      return
    }

    const agendaNotesError = validateNotes(notes)
    setNotesError(agendaNotesError)
    if (agendaNotesError) {
      showToast(
        isEs ? "Notas Inválidas" : "Invalid Agenda / Notes",
        agendaNotesError,
        "warning"
      )
      return
    }

    setIsSubmitting(true)
    try {
      // Live double-booking check directly against Supabase before inserting
      const latestCloud = await submissionsService.fetchScheduledMeetings()
      setCloudMeetings(latestCloud)
      const conflict = latestCloud.some(
        (m) =>
          m.data?.bookingStatus !== "cancelled" &&
          m.data?.date === selectedDate &&
          m.data?.time === activeTime
      )

      if (conflict) {
        showToast(
          isEs ? "Horario Recién Reservado" : "Slot Just Booked",
          isEs
            ? "Ese horario acaba de ser tomado. Selecciona otro disponible."
            : "That time slot was just reserved. Please pick another open slot.",
          "warning"
        )
        setIsSubmitting(false)
        return
      }

      let meetingLink = ""
      let googleEventId = ""
      let googleHtmlLink = ""
      let meetingProvider: "google_meet" | "pending_google_meet" | "none" = "none"
      let meetError = ""

      if (meetingType === "virtual") {
        const meetRes = await googleMeetService.createMeeting({
          title: `SiteFirstCheck: ${activeReasonObj?.label || selectedReason} (${companyName})`,
          date: selectedDate,
          time: activeTime,
          durationMinutes: 30,
          location: [activeJob?.name, jobAddress].filter(Boolean).join(" - "),
          description: `Company: ${companyName}\nRequested by: ${foremanName}\nJobsite: ${activeJob?.name || "Active Site"}\nNotes: ${notes.trim() || "None"}`,
          attendeeEmails: [foremanEmail, brokerEmail].filter(Boolean),
          includeGoogleMeet: true,
        })

        if (meetRes.ok && meetRes.meetingLink) {
          meetingLink = meetRes.meetingLink
          googleEventId = meetRes.googleEventId || ""
          googleHtmlLink = meetRes.htmlLink || ""
          meetingProvider = "google_meet"
        } else {
          meetingProvider = "pending_google_meet"
          meetError = meetRes.error || "Edge Function not deployed or Google OAuth error"
          showToast(
            isEs ? "Reunión guardada sin enlace Meet" : "Booked Without Google Meet Link",
            meetError,
            "warning"
          )
        }
      }

      const created = await addSubmission({
        moduleType: "schedule_meeting",
        title: `Meeting Booking: ${activeReasonObj?.label || selectedReason.toUpperCase()} (${companyName})`,
        data: {
          reason: selectedReason,
          reasonLabel: activeReasonObj?.label || selectedReason,
          meetingFormat: meetingType,
          meetingProvider,
          date: selectedDate,
          time: activeTime,
          durationMinutes: 30,
          requestedBy: foremanName,
          jobAddress,
          meetingLink,
          googleEventId,
          googleHtmlLink,
          meetError: meetError || undefined,
          bookingStatus: "confirmed",
          notes: notes.trim(),
        },
        recipients: [brokerEmail],
      })

      setConfirmedBooking(created)
      setNotes("")
      setNotesError("")
      await loadLiveAvailability()
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelBooking = async (booking: SubmissionRecord) => {
    if (booking.data?.googleEventId) {
      await googleMeetService.cancelMeeting(String(booking.data.googleEventId))
    }
    await updateSubmission(booking.id, {
      data: {
        bookingStatus: "cancelled",
        cancelledAt: new Date().toISOString(),
      },
    })
    setCloudMeetings((prev) =>
      prev.map((m) =>
        m.id === booking.id ? { ...m, data: { ...m.data, bookingStatus: "cancelled" } } : m
      )
    )
    if (confirmedBooking?.id === booking.id) {
      setConfirmedBooking(null)
    }
    showToast(
      isEs ? "Reunión Cancelada" : "Meeting Cancelled",
      isEs ? "El horario quedó libre nuevamente." : "Time slot released and reopened.",
      "info"
    )
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between gap-2 pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{isEs ? "Volver" : "Back"}</span>
        </button>

        <button
          type="button"
          onClick={() => void loadLiveAvailability()}
          disabled={isSyncingSlots}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary/15 px-2.5 py-1 rounded-full border border-primary/20 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`size-3 ${isSyncingSlots ? "animate-spin" : ""}`} />
          <span>{isEs ? "Sincronizar" : "Live Sync"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="p-2 rounded-2xl bg-primary/15 text-primary shrink-0">
            <Calendar className="size-4.5" />
          </div>
          <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 bg-primary/5 whitespace-nowrap shrink-0">
            {isEs ? "Asesoría 1-a-1" : "1-on-1 Advisory"}
          </Badge>
        </div>

        <div className="space-y-1">
          <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
            {isEs ? "Agendar Reunión de Agencia" : "Schedule a Meeting"}
          </h2>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            {isEs
              ? "Coordine una sesión en vivo con John Grace en Reliable Risk Management y reciba su invitación de calendario (.ics)."
              : "Book a live slot with John Grace at Reliable Risk Management and receive a real calendar invite (.ics)."}
          </p>
        </div>

        {/* Active Job Carryover Pill */}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-2 border-t border-primary/15 text-[11px] text-muted-foreground leading-snug">
          <Building2 className="size-3.5 text-primary shrink-0" />
          <span className="font-semibold text-foreground">{activeJob?.name}</span>
          {jobAddress && <span className="opacity-80">• {jobAddress}</span>}
        </div>
      </div>

      {/* Booking Confirmed Banner */}
      {confirmedBooking && (
        <Card className="border-emerald-500/40 bg-emerald-500/10">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-black text-emerald-950 dark:text-emerald-100">
                    {isEs ? "Reunión Confirmada y Enviada" : "Meeting Confirmed & Invite Dispatched"}
                  </h3>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-200 mt-0.5">
                    {confirmedBooking.data?.date} • {confirmedBooking.data?.time} •{" "}
                    {confirmedBooking.data?.reasonLabel}
                  </p>
                </div>
              </div>
              <Badge className="bg-emerald-600 text-white text-[9.5px] shrink-0">
                {isEs ? "CONFIRMADO" : "CONFIRMED"}
              </Badge>
            </div>

            {confirmedBooking.data?.meetingLink && (
              <a
                href={String(confirmedBooking.data.meetingLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background/90 border border-emerald-500/30 text-xs font-semibold text-primary hover:underline"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Video className="size-4 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {isGoogleMeetUrl(String(confirmedBooking.data.meetingLink))
                      ? isEs
                        ? "Unirse por Google Meet"
                        : "Join Google Meet"
                      : String(confirmedBooking.data.meetingLink)}
                  </span>
                </span>
                <ExternalLink className="size-3.5 shrink-0" />
              </a>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleDownloadIcsForRecord(confirmedBooking)}
                className="text-xs font-bold gap-1.5 border-emerald-600/40 bg-background cursor-pointer"
              >
                <CalendarPlus className="size-3.5 text-emerald-600" />
                <span>{isEs ? "Agregar al Calendario (.ics)" : "Add to Calendar (.ics)"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmedBooking(null)}
                className="text-xs font-bold cursor-pointer"
              >
                {isEs ? "Ocultar" : "Dismiss"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Meeting Reason */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground block">
          {isEs ? "Motivo de la Reunión:" : "Select Meeting Reason:"}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {meetingReasons.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedReason(r.id)}
              className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                selectedReason === r.id
                  ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/40"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Meeting Format */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground block">
          {isEs ? "Formato de Reunión:" : "Meeting Format:"}
        </label>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setMeetingType("virtual")}
            className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              meetingType === "virtual"
                ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                : "border-border bg-card text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <Video className="size-4" />
            <span>{isEs ? "Google Meet" : "Google Meet"}</span>
          </button>
          <button
            type="button"
            onClick={() => setMeetingType("phone")}
            className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              meetingType === "phone"
                ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                : "border-border bg-card text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <Phone className="size-4" />
            <span>{isEs ? "Teléfono" : "Phone Call"}</span>
          </button>
          <button
            type="button"
            onClick={() => setMeetingType("in_person")}
            className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              meetingType === "in_person"
                ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                : "border-border bg-card text-muted-foreground hover:bg-muted/40"
            }`}
          >
            <MapPin className="size-4" />
            <span>{isEs ? "Obra / Oficina" : "Jobsite / Office"}</span>
          </button>
        </div>
      </div>

      {/* Live Date & Open Slot Picker */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              {isEs ? "Fecha y Horarios en Vivo" : "Date & Live Open Timeslots"}
            </CardTitle>
            <Badge variant="outline" className="text-[10px] font-bold">
              {openSlotsCount}/{TIME_SLOTS.length} {isEs ? "libres" : "open"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0 text-xs">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground block">
              {isEs ? "Fecha Solicitada:" : "Requested Date:"}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: isEs ? "Hoy" : "Today", val: todayIso },
                { label: isEs ? "Siguiente Día Hábil" : "Next Business Day", val: getNextBusinessDateIso(1) },
                { label: isEs ? "En 3 Días Hábiles" : "+3 Business Days", val: getNextBusinessDateIso(3) },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedDate(preset.val)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selectedDate === preset.val
                      ? "bg-primary text-white border-primary"
                      : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <Input
              type="date"
              min={todayIso}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
              {isEs ? "Horarios Disponibles (30 min):" : "Available Slots (30 min):"}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {TIME_SLOTS.map((slot) => {
                const status = getSlotStatus(slot)
                const isSelected = activeTime === slot && status === "open"
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={status !== "open"}
                    onClick={() => setSelectedTime(slot)}
                    className={`py-2 px-1.5 rounded-xl border text-xs font-mono font-medium text-center transition-all flex flex-col items-center gap-0.5 ${
                      status !== "open"
                        ? "border-border/50 bg-muted/50 text-muted-foreground/60 cursor-not-allowed line-through"
                        : isSelected
                          ? "border-primary bg-primary text-primary-foreground font-bold shadow-xs cursor-pointer"
                          : "border-border bg-muted/20 text-foreground hover:bg-muted cursor-pointer"
                    }`}
                  >
                    <span>{slot}</span>
                    {status === "booked" && (
                      <span className="text-[9px] font-sans font-bold uppercase no-underline text-rose-500">
                        {isEs ? "Ocupado" : "Booked"}
                      </span>
                    )}
                    {status === "past" && (
                      <span className="text-[9px] font-sans font-semibold uppercase no-underline text-muted-foreground">
                        {isEs ? "Pasado" : "Past"}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              {isEs ? "Preguntas / Agenda para el Broker: *" : "Agenda / Notes for Broker: *"}
            </label>
            <Textarea
              value={notes}
              onChange={(e) => {
                const nextNotes = e.target.value
                setNotes(nextNotes)
                setNotesError(validateNotes(nextNotes))
              }}
              onBlur={() => setNotesError(validateNotes(notes))}
              aria-invalid={Boolean(notesError)}
              placeholder={
                isEs
                  ? "Comparte temas a revisar, números de póliza o preguntas para John Grace..."
                  : "Share agenda topics, policy numbers, or specific questions for John Grace..."
              }
              className={`text-xs ${notesError ? "border-destructive focus-visible:ring-destructive" : ""}`}
              rows={2}
            />
            {notesError && (
              <p className="text-[11px] font-medium text-destructive mt-1">
                {notesError}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="pt-1">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || !activeTime || openSlotsCount === 0}
          className="w-full text-xs font-bold gap-2 shadow-lg h-11 cursor-pointer"
        >
          <Send className="size-4" />
          <span>
            {isSubmitting
              ? isEs
                ? "Confirmando Horario..."
                : "Confirming Booking..."
              : isEs
                ? "Confirmar y Enviar Invitación"
                : "Confirm & Send Calendar Invite"}
          </span>
        </Button>
      </div>

      {/* Upcoming Live Scheduled Meetings */}
      {upcomingCompanyMeetings.length > 0 && (
        <section className="space-y-2 pt-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
              {isEs ? "Próximas Reuniones Agendadas" : "Upcoming Scheduled Meetings"}
            </h3>
            <span className="text-[10.5px] font-semibold text-muted-foreground">
              {upcomingCompanyMeetings.length}
            </span>
          </div>

          <div className="space-y-2">
            {upcomingCompanyMeetings.slice(0, 5).map((booking) => (
              <Card key={booking.id} className="border-border/80">
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-foreground">
                        {String(booking.data?.reasonLabel || booking.title)}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Clock className="size-3 text-primary shrink-0" />
                        <span>
                          {String(booking.data?.date)} • {String(booking.data?.time)}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-muted-foreground truncate">
                        {booking.jobSiteName}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[9.5px] shrink-0 capitalize">
                      {String(booking.data?.meetingFormat || "virtual").replace("_", " ")}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadIcsForRecord(booking)}
                      className="h-7 text-[11px] font-semibold gap-1 cursor-pointer"
                    >
                      <CalendarPlus className="size-3" />
                      <span>.ics</span>
                    </Button>

                    {booking.data?.meetingLink && (
                      <a
                        href={String(booking.data.meetingLink)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-primary/30 bg-primary/5 text-[11px] font-semibold text-primary hover:bg-primary/10"
                      >
                        <Video className="size-3" />
                        <span>
                          {isGoogleMeetUrl(String(booking.data.meetingLink))
                            ? isEs
                              ? "Unirse (Meet)"
                              : "Join Meet"
                            : isEs
                              ? "Unirse"
                              : "Join"}
                        </span>
                      </a>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleCancelBooking(booking)}
                      className="h-7 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 gap-1 ml-auto cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                      <span>{isEs ? "Cancelar" : "Cancel"}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
