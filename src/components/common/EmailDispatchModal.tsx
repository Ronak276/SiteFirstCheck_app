import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Mail, CheckCircle2, FileText, Bell, ShieldCheck, Download } from "lucide-react"
import { openReportPrintPreview } from "@/lib/pdfGenerator"

export function EmailDispatchModal() {
  const {
    isEmailModalOpen,
    closeEmailModal,
    latestDispatchedEmail,
    submissions,
    activeJob,
    companyName,
    foremanName,
    language,
  } = useApp()

  if (!latestDispatchedEmail) return null

  const isClaim = latestDispatchedEmail.type === "claim_alert"

  const handleDownloadPDF = () => {
    const matchedSub = submissions.find((s) => s.moduleType === latestDispatchedEmail.type) || submissions[0] || {
      id: `rep-${Date.now()}`,
      title: latestDispatchedEmail.subject,
      timestamp: "Today",
      companyName,
      foremanName,
      moduleType: latestDispatchedEmail.type || "daily_checklist",
      data: {},
      recipients: latestDispatchedEmail.to,
    }
    openReportPrintPreview(matchedSub as any, activeJob)
  }

  return (
    <Sheet open={isEmailModalOpen} onOpenChange={closeEmailModal} side="bottom">
      <SheetHeader>
        <div className="flex items-center gap-3 mb-1 pr-6">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-6" />
          </div>
          <div>
            <SheetTitle className="text-base font-black leading-tight">
              {language === "es" ? "Aviso Enviado a Gerencia" : "Report Dispatched to Boss & Broker"}
            </SheetTitle>
            <SheetDescription className="text-xs mt-0.5">
              {language === "es"
                ? "Notificación automática y reporte PDF entregados exitosamente"
                : "Automated routing & digital signed PDF delivered successfully"}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="space-y-3.5 py-2">
        {/* Email Header Envelope Card */}
        <div className="rounded-2xl border border-border bg-muted/40 p-3.5 text-xs space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2 gap-2">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5 shrink-0">
              <Mail className="size-3.5 text-primary shrink-0" />
              {language === "es" ? "Destinatarios (Para):" : "To Management:"}
            </span>
            <span className="font-mono font-semibold text-foreground text-right truncate">
              {latestDispatchedEmail.to.join(", ")}
            </span>
          </div>

          {latestDispatchedEmail.cc && latestDispatchedEmail.cc.length > 0 && (
            <div className="flex items-center justify-between border-b border-border/50 pb-2 gap-2">
              <span className="text-muted-foreground font-medium shrink-0">CC Broker:</span>
              <span className="font-mono text-foreground/80 text-right truncate">{latestDispatchedEmail.cc.join(", ")}</span>
            </div>
          )}

          <div className="flex flex-col gap-1 border-b border-border/50 pb-2">
            <span className="text-muted-foreground font-medium text-[11px]">Subject:</span>
            <span className="font-bold text-foreground text-xs leading-snug">{latestDispatchedEmail.subject}</span>
          </div>

          <div className="pt-1 text-muted-foreground text-xs leading-relaxed bg-background/80 p-3 rounded-xl border border-border/60">
            {latestDispatchedEmail.bodySummary}
          </div>
        </div>

        {/* Attached PDF Badge with 1-Click View/Download Button */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl border border-primary/20 bg-primary/5 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <FileText className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">
                Signed_Compliance_Report_{new Date().toISOString().split("T")[0]}.pdf
              </p>
              <p className="text-[10px] text-muted-foreground truncate">Digital Signature & Field Timestamp Certified</p>
            </div>
          </div>
          <Button
            size="xs"
            onClick={handleDownloadPDF}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1 rounded-xl shrink-0 cursor-pointer shadow-xs"
          >
            <Download className="size-3.5" />
            <span>Download PDF</span>
          </Button>
        </div>

        {/* High Priority Alert Notice if Claim */}
        {isClaim && (
          <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <Bell className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {language === "es"
                  ? "Alerta SMS de Alta Prioridad Enviada"
                  : "High-Priority SMS Dispatched"}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
                {language === "es"
                  ? "Se envió un mensaje de texto de emergencia al Director de Seguridad y Ajustador de Riesgos."
                  : "Emergency SMS alert was pushed to the Safety Director & Reliable Risk claims hotline."}
              </p>
            </div>
          </div>
        )}
      </div>

      <SheetFooter className="mt-3">
        <Button onClick={closeEmailModal} className="w-full h-11 text-sm font-bold shadow-md cursor-pointer">
          {language === "es" ? "Aceptar y Volver" : "Got It, Return to App"}
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
