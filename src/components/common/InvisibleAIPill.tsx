import * as React from "react"
import { Sparkles, Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface InvisibleAIPillProps {
  label: string
  confidence?: string
  className?: string
  showPrefix?: boolean
  onApply?: () => void
}

export function InvisibleAIPill({
  label,
  confidence = "98%",
  className = "",
  showPrefix = false,
}: InvisibleAIPillProps) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-primary/10 border border-primary/20 text-primary dark:text-orange-300 shrink-0 ${className}`}
    >
      <Sparkles className="size-3 text-primary animate-pulse shrink-0" />
      {showPrefix && <span className="font-semibold">AI Extracted:</span>}
      <span className="font-bold whitespace-nowrap">{label}</span>
      {confidence && (
        <Badge variant="outline" className="text-[9px] h-4 px-1.5 ml-0.5 border-primary/30 bg-primary/5 font-bold shrink-0">
          <Check className="size-2 mr-0.5 text-emerald-600" />
          {confidence}
        </Badge>
      )}
    </div>
  )
}
