import * as React from "react"
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react"

export interface ToastMessage {
  id: string
  title: string
  message?: string
  type?: "success" | "info" | "warning" | "error"
}

interface ToastNotificationProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastNotification({ toasts, onDismiss }: ToastNotificationProps) {
  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 inset-x-0 z-50 flex flex-col items-center pointer-events-none px-4 space-y-2 max-w-sm mx-auto">
      {toasts.map((toast) => {
        const isSuccess = toast.type === "success" || !toast.type
        const isWarning = toast.type === "warning"
        const isError = toast.type === "error"
        const isInfo = toast.type === "info"

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-xl backdrop-blur-md w-full animate-in slide-in-from-top-4 fade-in duration-200 transition-all ${
              isSuccess
                ? "bg-card/95 border-primary/30 text-foreground ring-1 ring-primary/20"
                : isWarning
                ? "bg-card/95 border-amber-500/40 text-foreground ring-1 ring-amber-500/20"
                : isError
                ? "bg-card/95 border-rose-500/40 text-foreground ring-1 ring-rose-500/20"
                : "bg-card/95 border-border/80 text-foreground"
            }`}
          >
            <div
              className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
                isSuccess
                  ? "bg-primary/15 text-primary"
                  : isWarning
                  ? "bg-amber-500/15 text-amber-700"
                  : isError
                  ? "bg-rose-500/15 text-rose-600"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {isSuccess && <CheckCircle2 className="size-4" />}
              {isWarning && <AlertTriangle className="size-4" />}
              {isError && <AlertTriangle className="size-4" />}
              {isInfo && <Info className="size-4" />}
            </div>

            <div className="flex-1 min-w-0 pr-1">
              <h4 className="text-xs font-bold text-foreground leading-tight">
                {toast.title}
              </h4>
              {toast.message && (
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  {toast.message}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="size-6 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 transition-colors cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
