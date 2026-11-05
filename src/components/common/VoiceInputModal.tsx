import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Sparkles, Check } from "lucide-react"

export function VoiceInputModal() {
  let app: any = null;
  try { app = useApp(); } catch { return null; }
  if (!app) return null;
  const {
    isVoiceModalOpen,
    closeVoiceModal,
    voiceContextField,
    onSpeechResultCallback,
    language,
  } = app

  const [isRecording, setIsRecording] = React.useState(true)
  const [transcript, setTranscript] = React.useState("")
  const [timerSeconds, setTimerSeconds] = React.useState(0)

  const sampleTranscriptsEn: Record<string, string> = {
    attendees: "Carlos Mendez, Jose Luis Ramirez, Mateo Gutierrez, Hector Morales, Alejandro Silva, and Diego Santos attending the talk.",
    hazardDescription: "Observed missing toe-board and unpinned guardrail clamp along Level 4 east slab edge. Loose rebar pieces nearby could fall through floor hole.",
    correctiveAction: "Immediately installed secondary wire-rope guardrail and cleared loose tie-wire scrap into trash bin within 10 minutes.",
    claimSummary: "Ready-mix truck chute bumped into concrete formwork corner post while reversing into bay 3. No injuries, cosmetic damage to formwork waler.",
    general: "Completed daily inspection with zero safety violations. All PPE in full compliance and silica water mist kits operating properly on saws.",
  }

  const sampleTranscriptsEs: Record<string, string> = {
    attendees: "Carlos Méndez, José Luis Ramírez, Mateo Gutiérrez, Héctor Morales, Alejandro Silva y Diego Santos presentes.",
    hazardDescription: "Se detectó falta de rodapié y abrazadera de barandal floja en el borde este del piso 4. Restos de varilla podrían caer por el hueco.",
    correctiveAction: "Se instaló barandal de cable de acero de inmediato y se recogieron los restos de alambre en 10 minutos.",
    claimSummary: "Canaleta del camión revolvedor rozó el poste de la formaleta al dar marcha atrás en la bahía 3. Sin lesiones personales.",
    general: "Inspección diaria completada sin violaciones de seguridad. Todo el equipo EPP en regla y sistemas de agua para sílice operando.",
  }

  React.useEffect(() => {
    let interval: any
    if (isVoiceModalOpen) {
      setIsRecording(true)
      setTimerSeconds(0)
      setTranscript("")

      // Pick realistic sample text based on field name
      const dict = language === "es" ? sampleTranscriptsEs : sampleTranscriptsEn
      let chosenText = dict.general
      if (voiceContextField.toLowerCase().includes("attendee") || voiceContextField.toLowerCase().includes("crew") || voiceContextField.toLowerCase().includes("worker")) {
        chosenText = dict.attendees
      } else if (voiceContextField.toLowerCase().includes("hazard") || voiceContextField.toLowerCase().includes("note") || voiceContextField.toLowerCase().includes("desc")) {
        chosenText = dict.hazardDescription
      } else if (voiceContextField.toLowerCase().includes("correct") || voiceContextField.toLowerCase().includes("action")) {
        chosenText = dict.correctiveAction
      } else if (voiceContextField.toLowerCase().includes("claim") || voiceContextField.toLowerCase().includes("incident")) {
        chosenText = dict.claimSummary
      }

      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1)
      }, 1000)

      // Auto transcribe after 2 seconds
      const timeout = setTimeout(() => {
        setTranscript(chosenText)
        setIsRecording(false)
      }, 2200)

      return () => {
        clearInterval(interval)
        clearTimeout(timeout)
      }
    }
  }, [isVoiceModalOpen, voiceContextField, language])

  const handleConfirm = () => {
    if (onSpeechResultCallback && transcript) {
      onSpeechResultCallback(transcript)
    }
    closeVoiceModal()
  }

  return (
    <Sheet open={isVoiceModalOpen} onOpenChange={closeVoiceModal} side="bottom">
      <SheetHeader>
        <div className="flex items-center gap-3 pr-6">
          <div className="p-2 rounded-2xl bg-primary/10 text-primary shrink-0">
            <Mic className="size-5" />
          </div>
          <div>
            <SheetTitle className="text-base font-black leading-tight">
              {language === "es" ? "Dictado por Voz en Campo" : "Field Voice-to-Text Entry"}
            </SheetTitle>
            <SheetDescription className="text-xs mt-0.5">
              {language === "es"
                ? `Habla con naturalidad para: ${voiceContextField || "Campo de texto"}`
                : `Speak naturally for: ${voiceContextField || "Text field"}`}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="py-4 flex flex-col items-center justify-center gap-3.5">
        {/* Animated Mic Ring */}
        <div className="relative flex items-center justify-center my-2">
          {isRecording && (
            <>
              <div className="absolute size-24 rounded-full bg-primary/20 animate-ping opacity-60" />
              <div className="absolute size-20 rounded-full bg-primary/30 animate-pulse" />
            </>
          )}
          <button
            type="button"
            onClick={() => setIsRecording(!isRecording)}
            className={`relative z-10 flex size-16 items-center justify-center rounded-full text-white shadow-xl transition-all ${
              isRecording ? "bg-primary scale-105" : "bg-muted-foreground"
            }`}
          >
            {isRecording ? <Mic className="size-8" /> : <MicOff className="size-8" />}
          </button>
        </div>

        {/* Audio Waveform visualization */}
        {isRecording ? (
          <div className="flex items-center gap-1.5 h-6">
            <span className="w-1.5 h-3 bg-primary rounded-full animate-bounce delay-75" />
            <span className="w-1.5 h-6 bg-primary rounded-full animate-bounce delay-150" />
            <span className="w-1.5 h-4 bg-primary rounded-full animate-bounce delay-100" />
            <span className="w-1.5 h-7 bg-primary rounded-full animate-bounce delay-200" />
            <span className="w-1.5 h-5 bg-primary rounded-full animate-bounce delay-75" />
            <span className="w-1.5 h-3 bg-primary rounded-full animate-bounce delay-150" />
            <span className="text-xs font-mono text-muted-foreground ml-2">00:0{timerSeconds}</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
            <Sparkles className="size-3.5" />
            {language === "es" ? "Transcripción y limpieza completadas" : "Speech transcribed & cleaned"}
          </div>
        )}

        {/* Transcribed Text Box */}
        <div className="w-full rounded-2xl border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-foreground min-h-[85px] shadow-inner">
          {transcript ? (
            <p className="font-medium text-foreground">{transcript}</p>
          ) : (
            <p className="text-muted-foreground italic text-center text-xs mt-3">
              {language === "es"
                ? "Escuchando su voz en español..."
                : "Listening to your voice audio..."}
            </p>
          )}
        </div>
      </div>

      <SheetFooter className="grid grid-cols-2 gap-2 mt-2">
        <Button variant="outline" onClick={closeVoiceModal} className="h-11">
          {language === "es" ? "Cancelar" : "Cancel"}
        </Button>
        <Button onClick={handleConfirm} disabled={!transcript} className="gap-1.5 h-11 font-bold shadow-md">
          <Check className="size-4" />
          {language === "es" ? "Insertar" : "Apply"}
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
