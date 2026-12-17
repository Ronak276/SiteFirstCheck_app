import * as React from "react"
import { useOptionalApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  CheckCircle2,
  FileText,
  Mail,
  Building2,
  User,
  ShieldCheck,
  Download,
  Clock,
  Bell,
  ArrowRight,
} from "lucide-react"
import { openReportPrintPreview } from "@/lib/pdfGenerator"
import { CLAIM_SMS_UPDATED_EVENT, getClaimSmsStatus, type ClaimSmsResult } from "@/services/smsService"

export function EmailDispatchModal() {
  const appState = useOptionalApp()
  const [pdfLink, setPdfLink] = React.useState<{ url: string; filename: string } | null>(null)
  const [isGeneratingPdf, setIsGeneratingPdf] = React.useState(false)

  const isEmailModalOpen = appState?.isEmailModalOpen ?? false
  const latestDispatchedEmail = appState?.latestDispatchedEmail ?? null
  const [smsStatus, setSmsStatus] = React.useState<ClaimSmsResult | null>(() =>
    getClaimSmsStatus(latestDispatchedEmail?.submissionId)
  )

  React.useEffect(() => {
    setPdfLink(null)
    setIsGeneratingPdf(false)
    setSmsStatus(getClaimSmsStatus(latestDispatchedEmail?.submissionId))
  }, [isEmailModalOpen, latestDispatchedEmail?.id, latestDispatchedEmail?.submissionId])

  React.useEffect(() => {
    const subId = latestDispatchedEmail?.submissionId
    if (!subId) return
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ submissionId: string; result: ClaimSmsResult }>).detail
      if (detail?.submissionId === subId) {
        setSmsStatus(detail.result)
      }
    }
    window.addEventListener(CLAIM_SMS_UPDATED_EVENT, handler)
    return () => window.removeEventListener(CLAIM_SMS_UPDATED_EVENT, handler)
  }, [latestDispatchedEmail?.submissionId])

  if (!appState || !latestDispatchedEmail) return null

  const {
    closeEmailModal,
    submissions,
    activeJob,
    companyName,
    foremanName,
    language,
    showToast,
  } = appState

  const isClaim = latestDispatchedEmail.type === "claim_alert"

  const handleDownloadPDF = async () => {
    const matchedSub =
      (latestDispatchedEmail.submissionId
        ? submissions.find((s: any) => s.id === latestDispatchedEmail.submissionId)
        : undefined) ||
      submissions.find((s: any) => s.moduleType === latestDispatchedEmail.type) ||
      submissions[0] || {
        id: `rep-${Date.now()}`,
        title: latestDispatchedEmail.subject,
        timestamp: "Today",
        companyName,
        foremanName,
        moduleType: latestDispatchedEmail.type || "daily_checklist",
        data: {},
        recipients: latestDispatchedEmail.to,
      }

    setIsGeneratingPdf(true)
    try {
      const result = await openReportPrintPreview(matchedSub as any, activeJob)
      if (result?.blobUrl) {
        setPdfLink({ url: result.blobUrl, filename: result.filename })
      }
      showToast?.(
        language === "es" ? "PDF Listo" : "PDF Ready",
        language === "es"
          ? "El reporte PDF se generó correctamente."
          : "Compliance Report PDF generated.",
        "success"
      )
    } catch (err) {
      console.error("[EmailDispatchModal] PDF generation failed:", err)
      showToast?.(
        language === "es" ? "Error al Generar PDF" : "PDF Error",
        language === "es"
          ? "No se pudo abrir el PDF en este dispositivo."
          : "Could not open or download the PDF. Please try again.",
        "error"
      )
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  const primaryRecipient = latestDispatchedEmail.to[0] || "Management Safety Inbox"
  const hasCc = Boolean(latestDispatchedEmail.cc && latestDispatchedEmail.cc.length > 0)

  return (
    <Sheet open={isEmailModalOpen} onOpenChange={closeEmailModal} side="bottom">
      <SheetHeader className="text-center pt-1 pb-1">
        {/* Modern Success Icon Badge */}
        <div className="size-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
          <CheckCircle2 className="size-6" />
        </div>

        <SheetTitle className="text-base font-bold text-foreground text-center tracking-tight">
          {language === "es" ? "Reporte Enviado Exitosamente" : "Audit Dispatched Successfully"}
        </SheetTitle>
        <SheetDescription className="text-xs text-muted-foreground text-center mt-0.5">
          {language === "es"
            ? "Copia firmada entregada a la gerencia y archivo de cumplimiento"
            : "Official signed report delivered to management and compliance archive"}
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-3 py-3">
        {/* Streamlined Clean Delivery Receipt Card */}
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-2xs text-xs">
          {/* Jobsite */}
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0 text-[11px]">
              <Building2 className="size-3.5 text-primary shrink-0" />
              {language === "es" ? "Proyecto:" : "Jobsite:"}
            </span>
            <span className="font-semibold text-foreground text-right truncate max-w-[220px]" title={activeJob?.name}>
              {activeJob?.name || "Active Project"}
            </span>
          </div>

          {/* Submitting Foreman */}
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0 text-[11px]">
              <User className="size-3.5 text-muted-foreground shrink-0" />
              {language === "es" ? "Responsable:" : "Foreman:"}
            </span>
            <span className="font-medium text-foreground text-right truncate max-w-[220px]">
              {foremanName} {companyName ? `• ${companyName}` : ""}
            </span>
          </div>

          {/* Email Recipient */}
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0 text-[11px]">
              <Mail className="size-3.5 text-emerald-600 shrink-0" />
              {language === "es" ? "Enviado a:" : "Emailed to:"}
            </span>
            <div className="text-right flex items-center gap-1.5 justify-end truncate">
              <span className="font-mono text-[11px] font-semibold text-foreground truncate max-w-[180px]" title={primaryRecipient}>
                {primaryRecipient}
              </span>
              {hasCc && (
                <Badge variant="outline" className="text-[9px] h-4 px-1 text-muted-foreground font-mono shrink-0">
                  +CC
                </Badge>
              )}
            </div>
          </div>

          {/* Verification Status & Time */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <ShieldCheck className="size-3" />
              {language === "es" ? "Firmado & Sincronizado" : "Signed & Cloud-Synced"}
            </span>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Clock className="size-3" />
              {language === "es" ? "Recién enviado" : "Just now"}
            </span>
          </div>
        </div>

        {/* Clean PDF Attachment Tile */}
        <div className="flex items-center justify-between p-3 rounded-2xl border border-border bg-muted/40 shadow-2xs gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                Signed_Compliance_Report.pdf
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                Official Cal/OSHA attestation & signature
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isGeneratingPdf}
            onClick={handleDownloadPDF}
            className="h-10 px-3.5 text-xs font-semibold gap-1.5 rounded-xl shrink-0 cursor-pointer touch-manipulation bg-background hover:bg-muted text-foreground border-border shadow-2xs"
          >
            <Download className="size-3.5 text-primary" />
            <span>{isGeneratingPdf ? "..." : "PDF"}</span>
          </Button>
        </div>

        {pdfLink && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary/5 border border-primary/20 text-[11px]">
            <span className="text-muted-foreground">
              {language === "es"
                ? "¿No se abrió automáticamente?"
                : "Didn't open automatically?"}
            </span>
            <a
              href={pdfLink.url}
              target="_blank"
              rel="noopener noreferrer"
              download={pdfLink.filename}
              className="font-bold text-primary underline shrink-0"
            >
              {language === "es" ? "Abrir / Descargar PDF" : "Tap to Open PDF"}
            </a>
          </div>
        )}

        {/* High Priority Claim SMS Status */}
        {isClaim && (
          <div
            className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 ${
              smsStatus?.success
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                : smsStatus && !smsStatus.skipped
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-200"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
            }`}
          >
            <Bell
              className={`size-4 shrink-0 mt-0.5 ${
                smsStatus?.success
                  ? "text-emerald-600 dark:text-emerald-400"
                  : smsStatus && !smsStatus.skipped
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-amber-600 dark:text-amber-400"
              }`}
            />
            <div>
              <p className="font-bold">
                {smsStatus?.success
                  ? language === "es"
                    ? "Alerta SMS Enviada"
                    : "Immediate SMS Dispatched"
                  : smsStatus?.skipped
                    ? language === "es"
                      ? "SMS Omitido"
                      : "Immediate SMS Skipped"
                    : smsStatus
                      ? language === "es"
                        ? "SMS No Enviado"
                        : "Immediate SMS Not Delivered"
                      : language === "es"
                        ? "Enviando Alerta SMS..."
                        : "Dispatching Immediate SMS..."}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5 leading-snug">
                {smsStatus?.success
                  ? smsStatus.to
                    ? `Sent to ${smsStatus.to}.`
                    : "SMS notification confirmed by provider."
                  : smsStatus
                    ? smsStatus.error || "SMS provider failed or is not configured."
                    : "Checking SMS delivery status..."}
              </p>
            </div>
          </div>
        )}
      </div>

      <SheetFooter className="mt-2 pt-1">
        <Button
          onClick={closeEmailModal}
          className="w-full h-11 text-xs font-bold rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm cursor-pointer"
        >
          {language === "es" ? "Listo, Volver a la App" : "Done, Return to Dashboard"}
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
