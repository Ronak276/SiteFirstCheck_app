import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
  side?: "bottom" | "top" | "left" | "right"
}

function Sheet({ open, onOpenChange, children, side = "bottom" }: SheetProps) {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }
    return () => {
      document.body.style.overflow = "unset"
    }
  }, [open])

  if (!open) return null

  const sideClasses = {
    bottom: "inset-x-0 bottom-0 max-w-2xl mx-auto max-h-[92vh] rounded-t-3xl border-t border-border/80 shadow-2xl animate-in slide-in-from-bottom duration-300 safe-area-bottom",
    top: "inset-x-0 top-0 max-w-2xl mx-auto max-h-[85vh] rounded-b-3xl border-b animate-in slide-in-from-top duration-300",
    left: "inset-y-0 left-0 max-w-xs w-full rounded-r-3xl border-r animate-in slide-in-from-left duration-300",
    right: "inset-y-0 right-0 max-w-sm w-full rounded-l-3xl border-l animate-in slide-in-from-right duration-300",
  }

  const content = (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={() => onOpenChange(false)}
      />
      {/* Sheet Content */}
      <div
        className={cn(
          "fixed z-50 flex flex-col bg-card p-6 shadow-2xl border-border overflow-y-auto",
          sideClasses[side]
        )}
      >
        {/* Drag handle pill for bottom sheet */}
        {side === "bottom" && (
          <div className="mx-auto -mt-2 mb-4 h-1.5 w-12 rounded-full bg-muted-foreground/30" />
        )}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  )

  return typeof document !== "undefined" ? createPortal(content, document.body) : content
}

function SheetHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 text-left mb-4 pr-10", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-lg font-bold tracking-tight text-foreground", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

function SheetFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-2 mt-6", className)}
      {...props}
    />
  )
}

export { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter }
