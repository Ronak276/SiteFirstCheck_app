import * as React from "react"
import { X } from "lucide-react"

interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  maxHeight?: string // e.g. "max-h-[85vh]"
  showCloseButton?: boolean
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxHeight = "max-h-[88vh]",
  showCloseButton = true,
}: BottomSheetProps) {
  const [dragY, setDragY] = React.useState(0)
  const [isDragging, setIsDragging] = React.useState(false)
  const startYRef = React.useRef<number>(0)
  const sheetRef = React.useRef<HTMLDivElement>(null)

  // Prevent background scroll when sheet is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  // Handle ESC key to dismiss
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    const currentY = e.touches[0].clientY
    const deltaY = currentY - startYRef.current
    if (deltaY > 0) {
      // Dragging downward
      setDragY(deltaY)
    }
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    if (dragY > 100) {
      // Threshold passed -> dismiss
      onClose()
    }
    setDragY(0)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Blurred Dim Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Container with Spring & Touch Physics */}
      <div
        ref={sheetRef}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? "none" : "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        className={`relative z-10 w-full max-w-lg mx-auto bg-card border-t border-border/80 rounded-t-[32px] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300 ${maxHeight}`}
      >
        {/* Swipe Handle Bar */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-full pt-3 pb-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none"
        >
          <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 transition-colors" />
        </div>

        {/* Header (Optional) */}
        {(title || showCloseButton) && (
          <div className="px-5 pb-3 pt-1 border-b border-border/50 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0 flex-1">
              {typeof title === "string" ? (
                <h3 className="text-base font-black text-foreground tracking-tight leading-snug truncate">
                  {title}
                </h3>
              ) : (
                title
              )}
              {description && (
                <p className="text-xs text-muted-foreground mt-0.5 font-medium truncate">
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        )}

        {/* Body Content with Native Smooth Scroll & Bottom Safe-Area Inset */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-safe space-y-4">
          {children}
        </div>
      </div>
    </div>
  )
}
