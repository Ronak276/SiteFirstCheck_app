import * as React from "react"
import { AlertCircle, Clock, CheckCircle2, Zap } from "lucide-react"
import type { TicketStatus, TicketPriority } from "@/types/ticket"

interface StatusBadgeProps {
  status?: TicketStatus
  priority?: TicketPriority
  className?: string
  showIcon?: boolean
}

export function StatusBadge({ status, priority, className = "", showIcon = true }: StatusBadgeProps) {
  if (priority) {
    switch (priority) {
      case "urgent":
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60 ${className}`}
          >
            {showIcon && <span className="size-1.5 rounded-full bg-rose-500 animate-ping" />}
            URGENT
          </span>
        )
      case "high":
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-orange-50 text-orange-700 border border-orange-200/80 shadow-2xs dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60 ${className}`}
          >
            {showIcon && <span className="size-1.5 rounded-full bg-orange-500" />}
            HIGH
          </span>
        )
      case "medium":
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-tight bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 ${className}`}
          >
            {showIcon && <span className="size-1.5 rounded-full bg-amber-500" />}
            MEDIUM
          </span>
        )
      case "low":
      default:
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-tight bg-slate-50 text-slate-700 border border-slate-200/80 shadow-2xs dark:bg-slate-900/60 dark:text-slate-300 dark:border-slate-800 ${className}`}
          >
            {showIcon && <span className="size-1.5 rounded-full bg-slate-400" />}
            LOW
          </span>
        )
    }
  }

  switch (status) {
    case "open":
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60 ${className}`}
        >
          {showIcon && <AlertCircle className="size-3 text-rose-600 dark:text-rose-400" />}
          Open
        </span>
      )
    case "in_progress":
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60 ${className}`}
        >
          {showIcon && <Clock className="size-3 text-amber-600 dark:text-amber-400" />}
          In Progress
        </span>
      )
    case "resolved":
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60 ${className}`}
        >
          {showIcon && <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />}
          Resolved
        </span>
      )
    case "escalated":
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-purple-50 text-purple-700 border border-purple-200 shadow-2xs dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900/60 ${className}`}
        >
          {showIcon && <Zap className="size-3 text-purple-600 dark:text-purple-400" />}
          Escalated
        </span>
      )
    default:
      return null
  }
}
