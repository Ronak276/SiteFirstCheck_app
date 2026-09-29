import * as React from "react"
import { Button } from "@/components/ui/button"
import { RotateCcw, Check, PenTool } from "lucide-react"

interface SignaturePadProps {
  onSave?: (dataUrl: string) => void
  label?: string
}

export function SignaturePad({
  onSave,
  label = "Sign above with your finger or stylus",
}: SignaturePadProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = React.useState(false)
  const [hasDrawn, setHasDrawn] = React.useState(false)

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY

    ctx.beginPath()
    ctx.moveTo(clientX - rect.left, clientY - rect.top)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY

    ctx.lineWidth = 2.5
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#1e293b" // dark slate
    ctx.lineTo(clientX - rect.left, clientY - rect.top)
    ctx.stroke()
    setHasDrawn(true)
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      if (canvasRef.current && onSave) {
        onSave(canvasRef.current.toDataURL())
      }
    }
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasDrawn(false)
    if (onSave) onSave("")
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border/80 bg-background/50 p-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-medium">
          <PenTool className="size-3.5 text-primary" />
          Digital Signature Pad
        </span>
        {hasDrawn && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            <Check className="size-3" /> Captured
          </span>
        )}
      </div>

      <div className="relative rounded-xl border border-border/70 bg-white dark:bg-slate-900/90 shadow-inner overflow-hidden">
        <canvas
          ref={canvasRef}
          width={380}
          height={110}
          className="w-full h-[110px] touch-none cursor-crosshair"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        <div className="pointer-events-none absolute inset-x-4 bottom-5 border-b border-muted-foreground/30 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground/50 tracking-wider font-mono">
            X _________________________________________________
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={clearCanvas}
          className="text-muted-foreground hover:text-destructive gap-1"
        >
          <RotateCcw className="size-3" />
          Clear
        </Button>
      </div>
    </div>
  )
}
