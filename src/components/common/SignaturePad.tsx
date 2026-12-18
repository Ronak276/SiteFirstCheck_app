import * as React from "react"
import { useOptionalApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { RotateCcw, Check, PenTool } from "lucide-react"

interface SignaturePadProps {
  onSave?: (dataUrl: string) => void
  label?: string
  initialValue?: string
  foremanName?: string
}

export function SignaturePad({
  onSave,
  label = "Sign above with your finger or stylus",
  initialValue,
  foremanName,
}: SignaturePadProps) {
  const appCtx = useOptionalApp()
  const isEs = appCtx?.language === "es"
  const resolvedLabel =
    label !== "Sign above with your finger or stylus"
      ? label
      : isEs
        ? "Firme arriba con su dedo o lápiz táctil"
        : label
  const resolvedForemanName =
    foremanName?.trim() || appCtx?.foremanName?.trim() || "Field Foreman"
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = React.useState(false)
  const [hasDrawn, setHasDrawn] = React.useState(Boolean(initialValue))

  // Restore initial signature onto canvas if provided
  React.useEffect(() => {
    if (initialValue && canvasRef.current) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      const img = new Image()
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        setHasDrawn(true)
      }
      img.src = initialValue
    }
  }, [initialValue])

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const { x, y } = getCanvasCoords(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const { x, y } = getCanvasCoords(e)

    ctx.lineWidth = 2.6
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#0f172a" // rich midnight slate
    ctx.lineTo(x, y)
    ctx.stroke()
    setHasDrawn(true)
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      if (canvasRef.current && onSave) {
        onSave(canvasRef.current.toDataURL("image/png"))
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

  // Quick Adopt Signature generator for fast field sign-off
  const adoptDefaultSignature = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.lineWidth = 2.4
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = "#0f172a"

    // Cursive stroke flourish
    ctx.beginPath()
    ctx.moveTo(35, 30)
    ctx.lineTo(40, 75)
    ctx.bezierCurveTo(45, 35, 75, 35, 70, 55)
    ctx.bezierCurveTo(65, 75, 45, 75, 38, 75)

    // Flowing cursive name
    ctx.moveTo(75, 65)
    ctx.bezierCurveTo(85, 55, 95, 70, 105, 60)
    ctx.bezierCurveTo(115, 50, 125, 70, 135, 58)
    ctx.bezierCurveTo(150, 45, 165, 75, 180, 55)
    ctx.bezierCurveTo(195, 45, 215, 70, 235, 55)
    ctx.bezierCurveTo(250, 48, 275, 72, 300, 58)

    // Underline stroke
    ctx.moveTo(35, 85)
    ctx.bezierCurveTo(120, 92, 220, 78, 330, 82)
    ctx.stroke()

    // Subtext printed name
    ctx.font = "bold 13px sans-serif"
    ctx.fillStyle = "#334155"
    ctx.fillText(resolvedForemanName, 42, 102)

    setHasDrawn(true)
    if (onSave) {
      onSave(canvas.toDataURL("image/png"))
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border/80 bg-background/50 p-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 font-medium">
          <PenTool className="size-3.5 text-primary" />
          {isEs ? "Panel de Firma Digital" : "Digital Signature Pad"}
        </span>
        {hasDrawn && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            <Check className="size-3" /> {isEs ? "Capturada" : "Captured"}
          </span>
        )}
      </div>

      <div className="relative rounded-xl border border-border bg-white shadow-inner overflow-hidden">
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

      <div className="flex flex-col gap-2 pt-0.5 sm:flex-row sm:items-center sm:justify-between text-xs">
        <span className="text-[11px] text-muted-foreground leading-snug">{resolvedLabel}</span>
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={adoptDefaultSignature}
            className="h-8 px-2.5 rounded-xl border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 gap-1 text-[11px] font-bold shrink-0 cursor-pointer"
          >
            <PenTool className="size-3" />
            {isEs ? "Usar Firma Guardada" : "Adopt Stylus Signature"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={clearCanvas}
            className="h-8 px-2.5 rounded-xl border-border/80 bg-background text-foreground/85 hover:text-destructive hover:border-destructive/40 hover:bg-destructive/5 gap-1 text-[11px] font-semibold shrink-0 cursor-pointer"
          >
            <RotateCcw className="size-3" />
            {isEs ? "Limpiar" : "Clear"}
          </Button>
        </div>
      </div>
    </div>
  )
}
