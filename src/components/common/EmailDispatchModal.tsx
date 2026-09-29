import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Mail, CheckCircle2, FileText, Send, Bell, PhoneCall, ShieldCheck } from "lucide-react"

export function EmailDispatchModal() {
  const {
    isEmailModalOpen,
    closeEmailModal,
    latestDispatchedEmail,
    language,
  } = useApp()

  if (!latestDispatchedEmail) return null

  const isClaim = latestDispatchedEmail.type === "claim_alert"

  return (
    <Dialog open={isEmailModalOpen} onOpenChange={closeEmailModal}>
      <DialogHeader>
        <div className="flex items-center gap-2 mb-1">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-6" />
          </div>
          <div>
            <DialogTitle className="text-base">
              {language === "es" ? "Aviso Enviado a Gerencia" : "Report Dispatched to Boss & Broker"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {language === "es"
                ? "Notificación automática y reporte PDF entregados exitosamente"
                : "Automated routing & digital signed PDF delivered successfully"}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* Email Header Envelope Card */}
        <div className="rounded-2xl border border-border bg-muted/40 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <span className="text-muted-foreground font-medium flex items-center gap-1.5">
              <Mail className="size-3.5 text-primary" />
              {language === "es" ? "Destinatarios (Para):" : "To Management:"}
            </span>
            <span className="font-mono font-semibold text-foreground">
              {latestDispatchedEmail.to.join(", ")}
            </span>
          </div>

          {latestDispatchedEmail.cc && latestDispatchedEmail.cc.length > 0 && (
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <span className="text-muted-foreground font-medium">CC Insurance Broker:</span>
              <span className="font-mono text-foreground/80">{latestDispatchedEmail.cc.join(", ")}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <span className="text-muted-foreground font-medium">Subject:</span>
            <span className="font-semibold text-foreground text-right">{latestDispatchedEmail.subject}</span>
          </div>

          <div className="pt-1 text-muted-foreground text-xs leading-relaxed bg-background/80 p-3 rounded-xl border border-border/60">
            {latestDispatchedEmail.bodySummary}
          </div>
        </div>

        {/* Attached PDF Badge */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-primary/20 bg-primary/5">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Signed_Compliance_Report_{new Date().toISOString().split("T")[0]}.pdf
              </p>
              <p className="text-[10px] text-muted-foreground">Digital Signature & Field Timestamp Certified</p>
            </div>
          </div>
          <Badge variant="success" className="text-[10px] gap-1">
            <ShieldCheck className="size-3" />
            Verified
          </Badge>
        </div>

        {/* High Priority Alert Notice if Claim */}
        {isClaim && (
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <Bell className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {language === "es"
                  ? "Alerta SMS de Alta Prioridad Enviada"
                  : "High-Priority SMS Dispatched"}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5">
                {language === "es"
                  ? "Se envió un mensaje de texto de emergencia al Director de Seguridad y Ajustador de Riesgos."
                  : "Emergency SMS alert was pushed to the Safety Director & Reliable Risk claims hotline."}
              </p>
            </div>
          </div>
        )}
      </div>

      <DialogFooter>
        <Button onClick={closeEmailModal} className="w-full">
          {language === "es" ? "Aceptar y Continuar" : "Got It, Return to App"}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
