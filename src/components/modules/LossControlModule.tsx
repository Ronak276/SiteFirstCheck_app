import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { InvisibleAIPill } from "@/components/common/InvisibleAIPill"
import { validateDescriptiveText, validatePersonName } from "@/lib/utils"
import {
  ArrowLeft,
  Send,
  Shield,
} from "lucide-react"

const VALID_TIME_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i

function toLocalDateIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function LossControlModule() {
  const {
    closeModule,
    activeJob,
    brokerEmail,
    addSubmission,
    showToast,
    language,
  } = useApp()

  const todayIso = toLocalDateIso(new Date())

  const [requestedDate, setRequestedDate] = React.useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    return toLocalDateIso(d)
  })
  const [dateError, setDateError] = React.useState("")
  const [preferredTime, setPreferredTime] = React.useState("09:00 AM")
  const [timeError, setTimeError] = React.useState("")
  const [focusArea, setFocusArea] = React.useState("Shoring & High-Rise Edge Fall Protection Audit")
  const [focusAreaError, setFocusAreaError] = React.useState("")
  const [jobScope, setJobScope] = React.useState(
    "Active level 4 concrete slab placement, rebar tying, and post-tension cable install."
  )
  const [jobScopeError, setJobScopeError] = React.useState("")
  const [attendeeName, setAttendeeName] = React.useState(activeJob.superintendent)
  const [attendeeNameError, setAttendeeNameError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    setAttendeeName(activeJob.superintendent || "")
    setAttendeeNameError("")
  }, [activeJob?.id])

  const validateVisitDate = (value: string): string => {
    if (!value) {
      return language === "es"
        ? "La fecha preferida de visita es obligatoria."
        : "Preferred visit date is required."
    }
    if (value < todayIso) {
      return language === "es"
        ? "No se pueden seleccionar fechas pasadas. Elija hoy o una fecha futura."
        : "Past dates are not allowed. Please select today or a future date."
    }
    return ""
  }

  const validatePreferredTime = (value: string): string => {
    const trimmed = value.trim()
    if (!trimmed) {
      return language === "es"
        ? "La hora preferida es obligatoria (ej., 09:00 AM)."
        : "Preferred time window is required (e.g., 09:00 AM)."
    }
    if (!VALID_TIME_REGEX.test(trimmed)) {
      return language === "es"
        ? "Ingrese una hora válida en formato HH:MM AM/PM (ej., 09:00 AM)."
        : "Enter a valid time in HH:MM AM/PM format (e.g., 09:00 AM)."
    }
    return ""
  }

  const validateFocusArea = (value: string): string => {
    const label = language === "es" ? "el enfoque de auditoría" : "Audit Focus"
    return validateDescriptiveText(value, label, language, 3) || ""
  }

  const validateJobScope = (value: string): string => {
    const label = language === "es" ? "la actividad o alcance en obra" : "Jobsite Activity / Scope"
    return validateDescriptiveText(value, label, language, 5) || ""
  }

  const validateSiteContact = (value: string): string => {
    const label = language === "es" ? "Contacto en Sitio" : "Site Contact"
    return validatePersonName(value, label, language, true) || ""
  }

  const handleSubmit = async () => {
    const visitDateError = validateVisitDate(requestedDate)
    const preferredTimeError = validatePreferredTime(preferredTime)
    const auditFocusError = validateFocusArea(focusArea)
    const scopeError = validateJobScope(jobScope)
    const siteContactError = validateSiteContact(attendeeName)

    setDateError(visitDateError)
    setTimeError(preferredTimeError)
    setFocusAreaError(auditFocusError)
    setJobScopeError(scopeError)
    setAttendeeNameError(siteContactError)

    const firstFailure = [
      {
        error: visitDateError,
        title: language === "es" ? "Fecha Inválida" : "Invalid Visit Date",
      },
      {
        error: preferredTimeError,
        title: language === "es" ? "Hora Inválida" : "Invalid Time Window",
      },
      {
        error: auditFocusError,
        title: language === "es" ? "Enfoque Inválido" : "Invalid Audit Focus",
      },
      {
        error: scopeError,
        title: language === "es" ? "Alcance Inválido" : "Invalid Jobsite Activity",
      },
      {
        error: siteContactError,
        title: language === "es" ? "Contacto Inválido" : "Invalid Site Contact",
      },
    ].find((entry) => Boolean(entry.error))

    if (firstFailure) {
      showToast(firstFailure.title, firstFailure.error, "error")
      return
    }

    const normalizedTime = preferredTime
      .trim()
      .replace(/\s*(am|pm)$/i, (_, meridiem: string) => ` ${meridiem.toUpperCase()}`)

    setIsSubmitting(true)
    await addSubmission({
      moduleType: "loss_control",
      title: `Loss Control Visit Request: ${activeJob.name}`,
      data: {
        projectName: activeJob.name,
        address: `${activeJob.address}, ${activeJob.cityStateZip}`,
        superintendent: attendeeName.trim(),
        requestedDate,
        preferredTime: normalizedTime,
        focusArea: focusArea.trim(),
        jobScope: jobScope.trim(),
      },
      recipients: ["losscontrol@reliableriskmgmt.com", brokerEmail],
    })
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

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="p-2 rounded-2xl bg-primary/15 text-primary shrink-0">
            <Shield className="size-4.5" />
          </div>
          <InvisibleAIPill label="100% Match" confidence="100%" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
            {language === "es" ? "Agendar Visita de Control de Pérdidas" : "Schedule Loss Control Visit"}
          </h2>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            {language === "es"
              ? "Solicite una auditoría técnica en obra coordinada con John Grace en Reliable Risk Management para reducir riesgos."
              : "Have a safety risk specialist coordinated through John Grace at Reliable Risk Management walk your site to verify OSHA compliance."}
          </p>
        </div>
      </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              {language === "es" ? "Fecha, Hora y Alcance de Auditoría" : "Audit Date, Time & Site Scope"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  {language === "es" ? "Fecha Preferida:" : "Preferred Visit Date:"}
                </label>
                <Input
                  type="date"
                  min={todayIso}
                  value={requestedDate}
                  onChange={(e) => {
                    const nextDate = e.target.value
                    setRequestedDate(nextDate)
                    setDateError(validateVisitDate(nextDate))
                  }}
                  aria-invalid={Boolean(dateError)}
                  className={`text-xs ${dateError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
                {dateError && (
                  <p className="text-[11px] font-medium text-destructive mt-1">
                    {dateError}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  {language === "es" ? "Horario Preferido:" : "Preferred Time Window:"}
                </label>
                <Input
                  value={preferredTime}
                  onChange={(e) => {
                    const nextTime = e.target.value
                    setPreferredTime(nextTime)
                    setTimeError(validatePreferredTime(nextTime))
                  }}
                  placeholder="09:00 AM"
                  aria-invalid={Boolean(timeError)}
                  className={`text-xs ${timeError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
                {timeError && (
                  <p className="text-[11px] font-medium text-destructive mt-1">
                    {timeError}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Enfoque de Auditoría / Preocupación Específica:" : "Audit Focus / Specific Concern:"}
              </label>
              <Input
                value={focusArea}
                onChange={(e) => {
                  const nextFocus = e.target.value
                  setFocusArea(nextFocus)
                  setFocusAreaError(validateFocusArea(nextFocus))
                }}
                aria-invalid={Boolean(focusAreaError)}
                className={`text-xs ${focusAreaError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                placeholder={language === "es" ? "Ej. Andamios, Zanjas, Izaje con Grúa" : "e.g. Scaffolding, Trenching, Crane Rigging"}
              />
              {focusAreaError && (
                <p className="text-[11px] font-medium text-destructive mt-1">
                  {focusAreaError}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Actividad Actual de Obra / Alcance:" : "Current Jobsite Activity / Scope:"}
              </label>
              <Textarea
                value={jobScope}
                onChange={(e) => {
                  const nextScope = e.target.value
                  setJobScope(nextScope)
                  setJobScopeError(validateJobScope(nextScope))
                }}
                aria-invalid={Boolean(jobScopeError)}
                className={`text-xs ${jobScopeError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                placeholder={language === "es" ? "Ej. Colado de losa nivel 4, armado de varilla y postensado" : "e.g. Level 4 concrete slab placement, rebar tying, and post-tension install"}
                rows={3}
              />
              {jobScopeError && (
                <p className="text-[11px] font-medium text-destructive mt-1">
                  {jobScopeError}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Contacto en Obra para Acompañar al Inspector:" : "Site Contact to Accompany Inspector:"}
              </label>
              <Input
                value={attendeeName}
                onChange={(e) => {
                  const nextContact = e.target.value
                  setAttendeeName(nextContact)
                  setAttendeeNameError(validateSiteContact(nextContact))
                }}
                aria-invalid={Boolean(attendeeNameError)}
                className={`text-xs ${attendeeNameError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                placeholder="e.g. Elena Rossi"
              />
              {attendeeNameError && (
                <p className="text-[11px] font-medium text-destructive mt-1">
                  {attendeeNameError}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            {language === "es" ? "Enviar Solicitud de Auditoría" : "Route Loss Control Audit Request"}
          </Button>
        </div>
      </div>
  )
}
