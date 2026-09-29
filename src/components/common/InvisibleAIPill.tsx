import * as React from "react"
import { Sparkles, Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface InvisibleAIPillProps {
  label: string
  confidence?: string
  className?: string
  onApply?: () => void
}

export function InvisibleAIPill({
  label,
  confidence = "98% accuracy",
  className,
}: InvisibleAIPillProps) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-primary/10 border border-primary/20 text-primary dark:text-orange-300 ${className}`}
    >
      <Sparkles className="size-3.5 text-primary animate-pulse" />
      <span className="font-semibold">AI Extracted:</span>
      <span className="opacity-90">{label}</span>
      <Badge variant="outline" className="text-[10px] h-4 px-1.5 ml-1 border-primary/30 bg-primary/5">
        <Check className="size-2.5 mr-0.5 text-emerald-500" />
        {confidence}
      </Badge>
    </div>
  )
}
