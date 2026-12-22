import * as React from "react"
import { useApp } from "@/context/AppContext"
import { useSupport } from "@/context/SupportContext"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Button } from "@/components/ui/button"
import { validateDescriptiveText } from "@/lib/utils"
import {
  Smartphone,
  AlertTriangle,
  CreditCard,
  HelpCircle,
  Building2,
  Send,
  Loader2,
  CheckCircle2,
} from "lucide-react"
import type { TicketCategory, TicketPriority } from "@/types/ticket"

export function CreateTicketSheet() {
  const { activeJob, foremanName, showToast, language } = useApp()
  const { activeSheet, closeSupportSheet, createTicket, openListSheet } = useSupport()

  const isOpen = activeSheet === "create"
  const isEs = language === "es"
  const lang: "en" | "es" = isEs ? "es" : "en"

  const [category, setCategory] = React.useState<TicketCategory>("app_sync")
  const [priority, setPriority] = React.useState<TicketPriority>("medium")
  const [subject, setSubject] = React.useState("")
  const [subjectTouched, setSubjectTouched] = React.useState(false)
  const [description, setDescription] = React.useState("")
  const [descriptionTouched, setDescriptionTouched] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const subjectError = validateDescriptiveText(
    subject,
    isEs ? "el Resumen Breve" : "Brief Subject",
    lang,
    3,
    true
  )
  const showSubjectError =
    Boolean(subjectError) && (subjectTouched || subject.trim().length > 0)

  const descriptionError = validateDescriptiveText(
    description,
    isEs ? "los Detalles del Problema" : "Problem Details",
    lang,
    5,
    true
  )
  const showDescriptionError =
    Boolean(descriptionError) && (descriptionTouched || description.trim().length > 0)

  const quickPills: { id: TicketCategory; label: string; icon: any; defaultSubject: string }[] = [
    {
      id: "app_sync",
      label: language === "es" ? "Falla de Sincronización" : "App Sync Failed",
      icon: Smartphone,
      defaultSubject: "Offline cache not uploading to dashboard",
    },
    {
      id: "site_hazard",
      label: language === "es" ? "Peligro en Obra / OSHA" : "Site Hazard / OSHA",
      icon: AlertTriangle,
      defaultSubject: "Immediate safety hazard flagged on site",
    },
    {
      id: "badge_access",
      label: language === "es" ? "Acceso / Credencial" : "Badge / Access",
      icon: CreditCard,
      defaultSubject: "Crew worker access issue",
    },
    {
      id: "general",
      label: language === "es" ? "Pregunta General" : "General Question",
      icon: HelpCircle,
      defaultSubject: "Assistance required from safety desk",
    },
  ]

  const handleSelectPill = (item: (typeof quickPills)[0]) => {
    setCategory(item.id)
    if (!subject || quickPills.some((p) => p.defaultSubject === subject)) {
      setSubject(item.defaultSubject)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubjectTouched(true)
    setDescriptionTouched(true)
    const firstErr = subjectError || descriptionError
    if (firstErr) {
      showToast(isEs ? "Campos Inválidos" : "Validation Error", firstErr, "warning")
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createTicket({
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
      })

      if (created) {
        // Reset form
        setSubject("")
        setSubjectTouched(false)
        setDescription("")
        setDescriptionTouched(false)
        setCategory("app_sync")
        setPriority("medium")
        // Switch to ticket list view
        openListSheet()
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={closeSupportSheet}
      title={
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary animate-pulse" />
          <span>{language === "es" ? "Reportar Problema Rápido" : "20-Sec Quick Report"}</span>
        </div>
      }
      description={
        language === "es"
          ? "Soporte directo con supervisores y administradores de seguridad"
          : "Direct live assistance from safety supervisors and admins"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Auto-detected Jobsite Banner */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/50 border border-border/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="size-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                {language === "es" ? "Obra Activa Pre-seleccionada" : "Active Clocked Jobsite"}
              </span>
              <p className="text-xs font-bold text-foreground truncate">
                {activeJob?.name || "Main Construction HQ"}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
            Auto-linked
          </span>
        </div>

        {/* Quick Category Selector Pills */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-foreground block">
            {language === "es" ? "Categoría del Incidente" : "Incident Category"}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {quickPills.map((item) => {
              const Icon = item.icon
              const isSelected = category === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPill(item)}
                  className={`flex items-center gap-2 p-2.5 rounded-2xl text-left border text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card border-border/70 text-foreground hover:bg-muted/40"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Priority Level Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-foreground block">
            {language === "es" ? "Nivel de Urgencia" : "Urgency & Priority"}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["low", "medium", "urgent"] as TicketPriority[]).map((p) => {
              const isSelected = priority === p
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-2 px-2 rounded-xl text-center text-xs font-bold capitalize border transition-all cursor-pointer ${
                    isSelected
                      ? p === "urgent"
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              )
            })}
          </div>
        </div>

        {/* Subject Summary */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-foreground block">
            {language === "es" ? "Resumen Breve *" : "Brief Subject *"}
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={subject}
            aria-invalid={showSubjectError}
            onChange={(e) => {
              setSubject(e.target.value)
              if (!subjectTouched) setSubjectTouched(true)
            }}
            onBlur={() => setSubjectTouched(true)}
            placeholder={
              language === "es"
                ? "Ej. Fallo al subir fotos de inspección"
                : "e.g. Offline sync failing on iPad"
            }
            className={`w-full h-11 px-3.5 rounded-2xl bg-card border text-xs font-medium focus:outline-hidden text-foreground ${
              showSubjectError ? "border-destructive focus:border-destructive" : "border-border/80 focus:border-primary"
            }`}
          />
          {showSubjectError && (
            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
              {subjectError}
            </p>
          )}
        </div>

        {/* Detailed Description */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-foreground block">
            {language === "es" ? "Detalles del Problema *" : "Problem Details / What Happened *"}
          </label>
          <textarea
            required
            rows={3}
            maxLength={600}
            value={description}
            aria-invalid={showDescriptionError}
            onChange={(e) => {
              setDescription(e.target.value)
              if (!descriptionTouched) setDescriptionTouched(true)
            }}
            onBlur={() => setDescriptionTouched(true)}
            placeholder={
              language === "es"
                ? "Describe qué botón presionaste o qué mensaje de error apareció..."
                : "Describe what happened, error message, or site conditions..."
            }
            className={`w-full p-3.5 rounded-2xl bg-card border text-xs font-medium focus:outline-hidden text-foreground resize-none ${
              showDescriptionError ? "border-destructive focus:border-destructive" : "border-border/80 focus:border-primary"
            }`}
          />
          {showDescriptionError && (
            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
              {descriptionError}
            </p>
          )}
        </div>

        {/* Submit Action */}
        <div className="pt-2 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={openListSheet}
            className="h-11 px-4 rounded-2xl text-xs font-bold border-border/80"
          >
            {language === "es" ? "Mis Tickets" : "View Tickets"}
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting || !subject.trim() || !description.trim()}
            className="flex-1 h-11 rounded-2xl text-xs font-bold bg-primary hover:bg-primary/90 text-white gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{language === "es" ? "Enviando..." : "Submitting..."}</span>
              </>
            ) : (
              <>
                <Send className="size-4" />
                <span>{language === "es" ? "Enviar a Soporte" : "Dispatch Ticket"}</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
